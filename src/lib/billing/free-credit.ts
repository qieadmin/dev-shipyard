import type { Rates } from "@/lib/agent/pricing";

// What DevStation will spend on free launch credit.
//
//   FREE_CREDIT_GLOBAL_DAILY_USD    all accounts, UTC day, default $50
//   FREE_CREDIT_GLOBAL_MONTHLY_USD  all accounts, calendar month, default $600
//   FREE_RUN_MAX_USD                one free run, default $2
//
// "Free" is the part of a charged call drawn from launch credit. Purchased
// credit (top-ups, Pro's included credit, admin adjustments) is used first
// and is not counted, and a run paid entirely from it is not stopped by
// these caps. The figures are what the account is charged (model cost times
// the markup), which is what leaves the launch-credit balance.

export const FREE_PAUSED_DAY = "Free builds are paused until tomorrow. Top up credit to continue.";
export const FREE_PAUSED_MONTH =
  "Free builds are paused until next month. Top up credit to continue.";

export function freeRunStopped(maxUsd: number): string {
  return `This free build reached its limit of $${maxUsd.toFixed(2)}. Top up credit to continue.`;
}

export interface FreeCreditCaps {
  dailyUsd: number;
  monthlyUsd: number;
  runUsd: number;
}

function money(raw: string | undefined, fallback: number, max = 1_000_000): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(max, n);
}

export function freeCreditCaps(
  env: Record<string, string | undefined> = process.env,
): FreeCreditCaps {
  return {
    dailyUsd: money(env.FREE_CREDIT_GLOBAL_DAILY_USD, 50),
    monthlyUsd: money(env.FREE_CREDIT_GLOBAL_MONTHLY_USD, 600),
    runUsd: money(env.FREE_RUN_MAX_USD, 2),
  };
}

/** Purchased credit is spent before launch credit. */
export function creditPools(input: { launch: number; claimed: number; spent: number }): {
  purchasedLeft: number;
  launchLeft: number;
  /** The next charge comes out of launch credit. */
  fromFree: boolean;
} {
  const purchased = Math.max(0, input.claimed - input.launch);
  const purchasedLeft = Math.max(0, purchased - input.spent);
  const launchLeft = Math.max(0, input.launch - Math.max(0, input.spent - purchased));
  return { purchasedLeft, launchLeft, fromFree: purchasedLeft <= 0 && launchLeft > 0 };
}

/** How much of one charge is purchased credit, and how much is launch credit. */
export function splitCharge(
  purchasedLeft: number,
  launchLeft: number,
  billed: number,
): { fromPurchased: number; fromFree: number } {
  const bill = Math.max(0, billed);
  const fromPurchased = Math.min(bill, Math.max(0, purchasedLeft));
  const fromFree = Math.min(Math.max(0, bill - fromPurchased), Math.max(0, launchLeft));
  return { fromPurchased, fromFree };
}

/** Output tokens whose billed cost still fits in `budgetUsd`. Null when the
 *  input alone does not fit, so the call must not start. */
export function capOutputTokens(input: {
  inputTokens: number;
  requestedOutput: number;
  rates: Rates;
  markup: number;
  budgetUsd: number;
}): number | null {
  const markup = input.markup > 0 ? input.markup : 1;
  const inputCost = (Math.max(0, input.inputTokens) / 1e6) * input.rates.input * markup;
  if (inputCost > input.budgetUsd + 1e-9) return null;
  const per = (input.rates.output / 1e6) * markup;
  if (per <= 0) return Math.max(0, input.requestedOutput);
  const fit = Math.floor((input.budgetUsd - inputCost) / per);
  return Math.max(0, Math.min(input.requestedOutput, fit));
}

export function billedEstimate(
  inputTokens: number,
  outputTokens: number,
  rates: Rates,
  markup: number,
): number {
  const m = markup > 0 ? markup : 1;
  return (
    ((Math.max(0, inputTokens) / 1e6) * rates.input +
      (Math.max(0, outputTokens) / 1e6) * rates.output) *
    m
  );
}

export type FreeRefusal = "day" | "month" | "run";

export function freeRefusalMessage(reason: FreeRefusal, runUsd: number): string {
  if (reason === "month") return FREE_PAUSED_MONTH;
  if (reason === "run") return freeRunStopped(runUsd);
  return FREE_PAUSED_DAY;
}

interface Hold {
  owner: string;
  turn: string | null;
  granted: number;
  used: number;
  at: number;
}

interface SpendRow {
  owner: string;
  billed: number;
  free: number;
  at: number;
}

export interface ChargeResult {
  ok: true;
  free: number;
  /** The most this call may be billed. The caller shrinks the answer to fit. */
  allowedBilled: number;
  index: number;
}

export interface ChargeRefusal {
  ok: false;
  reason: FreeRefusal;
}

/**
 * The rules the database enforces under one lock. Tests drive this directly.
 * Two calls cannot both pass a cap that only one of them fits in, because
 * every change waits for the previous one.
 */
export class FreeCreditBook {
  private holds: Hold[] = [];
  private rows: SpendRow[] = [];
  private chain: Promise<void> = Promise.resolve();
  /** Launch and purchased balances, keyed by owner. */
  balances = new Map<string, { launch: number; purchased: number }>();

  constructor(private caps: FreeCreditCaps) {}

  private lock<T>(fn: () => T): Promise<T> {
    const run = this.chain.then(fn);
    this.chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private spent(owner: string): number {
    return this.rows.filter((r) => r.owner === owner).reduce((s, r) => s + r.billed, 0);
  }

  private committed(since: number): number {
    const billed = this.rows.filter((r) => r.at >= since).reduce((s, r) => s + r.free, 0);
    const held = this.holds
      .filter((h) => h.at >= since)
      .reduce((s, h) => s + Math.max(0, h.granted - h.used), 0);
    return billed + held;
  }

  /** Actual launch-credit charges, not the in-progress holds. */
  totals(now: number, dayStart: number, monthStart: number): { day: number; month: number } {
    const sum = (since: number) =>
      this.rows.filter((r) => r.at >= since && r.at <= now).reduce((s, r) => s + r.free, 0);
    return { day: sum(dayStart), month: sum(monthStart) };
  }

  begin(
    owner: string,
    now: number,
    dayStart: number,
    monthStart: number,
  ): Promise<{ ok: true; free: boolean } | ChargeRefusal> {
    return this.lock(() => {
      const pools = this.pools(owner);
      if (!pools.fromFree) return { ok: true as const, free: false };
      const room = this.room(pools.launchLeft, dayStart, monthStart);
      if (room.reason) return { ok: false as const, reason: room.reason };
      this.holds.push({ owner, turn: null, granted: room.usd, used: 0, at: now });
      return { ok: true as const, free: true };
    });
  }

  charge(input: {
    owner: string;
    turn: string;
    billed: number;
    floor: number;
    now: number;
    dayStart: number;
    monthStart: number;
  }): Promise<ChargeResult | ChargeRefusal> {
    return this.lock(() => {
      const pools = this.pools(input.owner);
      const split = splitCharge(pools.purchasedLeft, pools.launchLeft, input.billed);
      if (split.fromFree <= 0) {
        this.rows.push({ owner: input.owner, billed: input.billed, free: 0, at: input.now });
        return {
          ok: true as const,
          free: 0,
          allowedBilled: input.billed,
          index: this.rows.length - 1,
        };
      }
      let hold = this.holds.find((h) => h.owner === input.owner && h.turn === input.turn);
      if (!hold) {
        hold = this.holds.find((h) => h.owner === input.owner && h.turn === null);
        if (hold) hold.turn = input.turn;
      }
      if (!hold) {
        const room = this.room(pools.launchLeft, input.dayStart, input.monthStart);
        if (room.reason) return { ok: false as const, reason: room.reason };
        hold = { owner: input.owner, turn: input.turn, granted: room.usd, used: 0, at: input.now };
        this.holds.push(hold);
      }
      const remaining = Math.max(0, hold.granted - hold.used);
      if (remaining <= 1e-9) return { ok: false as const, reason: "run" };
      const take = Math.min(split.fromFree, remaining);
      const allowed = split.fromPurchased + take;
      if (allowed + 1e-9 < input.floor) return { ok: false as const, reason: "run" };
      hold.used += take;
      this.rows.push({ owner: input.owner, billed: allowed, free: take, at: input.now });
      return { ok: true as const, free: take, allowedBilled: allowed, index: this.rows.length - 1 };
    });
  }

  /** A call finished for less than it held. The run may spend the rest. */
  settle(index: number, turn: string, actualBilled: number): void {
    const row = this.rows[index];
    if (!row) return;
    const reservedFree = row.free;
    const nextFree = Math.min(reservedFree, Math.max(0, actualBilled));
    row.billed = Math.max(0, actualBilled);
    row.free = nextFree;
    const hold = this.holds.find((h) => h.owner === row.owner && h.turn === turn);
    if (hold) hold.used = Math.max(0, hold.used - (reservedFree - nextFree));
  }

  release(owner: string, workspacePrefix: string): void {
    for (const hold of this.holds) {
      if (hold.owner !== owner || !hold.turn) continue;
      if (hold.turn.startsWith(`${workspacePrefix}:`)) hold.granted = hold.used;
    }
  }

  private pools(owner: string): { purchasedLeft: number; launchLeft: number; fromFree: boolean } {
    const bal = this.balances.get(owner) ?? { launch: 0, purchased: 0 };
    return creditPools({
      launch: bal.launch,
      claimed: bal.launch + bal.purchased,
      spent: this.spent(owner),
    });
  }

  private room(
    launchLeft: number,
    dayStart: number,
    monthStart: number,
  ): { usd: number; reason?: FreeRefusal } {
    const dayLeft = this.caps.dailyUsd - this.committed(dayStart);
    const monthLeft = this.caps.monthlyUsd - this.committed(monthStart);
    const usd = Math.min(this.caps.runUsd, launchLeft, dayLeft, monthLeft);
    if (usd <= 1e-9) {
      return { usd: 0, reason: monthLeft <= 1e-9 && dayLeft > 1e-9 ? "month" : "day" };
    }
    return { usd };
  }
}
