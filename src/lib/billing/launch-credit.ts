// How much launch credit an account is offered.
//
//   LAUNCH_CREDIT_USD        the standard amount (default $5)
//   LAUNCH_CREDIT_QIE_ID_USD the amount for an account whose linked wallet
//                            holds a .qie name (default $8: two builds at
//                            about $3.50 to $4 each)
//
// One bonus per account and per QIE ID name. The database enforces that
// (claim_launch_credit_v3). This module only decides the amount.

export const QIE_ID_SITE = "https://id.qie.digital";
export const QIE_ID_UPSELL = "Get your QIE ID to build 2 apps free";
/** The login label, when a control signs the person in with QIE ID. */
export const QIE_ID_SIGN_IN = "Sign in with QIE ID";

function money(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  if (raw === undefined || raw.trim() === "" || !Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n * 100) / 100));
}

function whole(raw: string | undefined, fallback: number, max: number): number {
  const n = Number(raw);
  if (raw === undefined || raw.trim() === "" || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(0, Math.floor(n)));
}

/** How many accounts may ever claim launch credit. The seeded database row
 *  was 20, then 1000. An explicit env var wins, otherwise 300. */
export function launchGrantCap(env: Record<string, string | undefined> = process.env): number {
  return whole(env.LAUNCH_CREDIT_MAX_GRANTS, 300, 1_000_000);
}

/** New claims allowed per UTC day, so the whole grant cap cannot be taken
 *  in one afternoon. */
export function launchDailyGrantCap(env: Record<string, string | undefined> = process.env): number {
  return whole(env.LAUNCH_CREDIT_DAILY_GRANTS, 20, 100_000);
}

/** The caps written into usage_settings. An explicit env var wins. A stored
 *  20 or 1000 (the old defaults) becomes 300, and a stored 100 becomes 20.
 *  Any other admin value is left alone. */
export function resolvedLaunchCaps(
  current: { launchSlots: number | null; launchDailyGrants: number | null },
  env: Record<string, string | undefined> = process.env,
): { launchSlots: number; launchDailyGrants: number } {
  const slotsEnv = env.LAUNCH_CREDIT_MAX_GRANTS;
  const dailyEnv = env.LAUNCH_CREDIT_DAILY_GRANTS;
  const slots =
    slotsEnv !== undefined && slotsEnv.trim() !== ""
      ? launchGrantCap(env)
      : current.launchSlots === null || current.launchSlots === 20 || current.launchSlots === 1000
        ? launchGrantCap(env)
        : current.launchSlots;
  const daily =
    dailyEnv !== undefined && dailyEnv.trim() !== ""
      ? launchDailyGrantCap(env)
      : current.launchDailyGrants === null || current.launchDailyGrants === 100
        ? launchDailyGrantCap(env)
        : current.launchDailyGrants;
  return { launchSlots: slots, launchDailyGrants: daily };
}

/** The upsell as a Markdown link, for a chat message. */
export function creditUpsellLink(): string {
  return `[${QIE_ID_UPSELL}](${QIE_ID_SITE})`;
}

/** True only when Qwen is actually offered and today's free allowance is
 *  more than zero. A $0 allowance, or a deployment with no Fortytwo key,
 *  must not say Qwen is free. */
export function showFreeQwenLine(input: {
  allowanceUsd: number | null | undefined;
  unavailable?: readonly string[] | null;
}): boolean {
  if (!((input.allowanceUsd ?? 0) > 0)) return false;
  const gone = input.unavailable ?? [];
  return !gone.includes("qwen-3.8-27b") && !gone.includes("auto");
}

/** The standard launch credit. An explicit env var wins over the admin setting. */
export function standardLaunchCreditUsd(
  env: Record<string, string | undefined> = process.env,
  settingsAmount?: number,
): number {
  if (env.LAUNCH_CREDIT_USD !== undefined && env.LAUNCH_CREDIT_USD.trim() !== "") {
    return money(env.LAUNCH_CREDIT_USD, 5);
  }
  if (settingsAmount !== undefined && Number.isFinite(settingsAmount)) {
    return money(String(settingsAmount), 5);
  }
  return 5;
}

/** Enough for two builds. Never below the standard amount. */
export function qieIdLaunchCreditUsd(
  env: Record<string, string | undefined> = process.env,
  standard = standardLaunchCreditUsd(env),
): number {
  return Math.max(standard, money(env.LAUNCH_CREDIT_QIE_ID_USD, 8));
}

export interface LaunchDecision {
  /** What this claim should set the account's launch credit to. */
  amountUsd: number;
  /** The .qie name the bonus is tied to, or null for the standard amount. */
  qieName: string | null;
  mode: "claim" | "top_up" | "none";
}

/**
 * What to grant. `alreadyUsd` is what this account already holds (0 if it
 * has not claimed). A QIE ID raises the amount once; it never grants a
 * second claim, and a lookup that failed does not invent a name.
 */
export function launchDecision(input: {
  standardUsd: number;
  holderUsd: number;
  /** Verified "name.qie", or null. */
  qieName: string | null;
  alreadyUsd: number;
}): LaunchDecision {
  const name = normalizeQieName(input.qieName);
  const amount = name ? input.holderUsd : input.standardUsd;
  if (input.alreadyUsd <= 0) return { amountUsd: amount, qieName: name, mode: "claim" };
  if (name && input.alreadyUsd + 0.001 < amount) {
    return { amountUsd: amount, qieName: name, mode: "top_up" };
  }
  return { amountUsd: input.alreadyUsd, qieName: name, mode: "none" };
}

/** "Alice.qie" → "alice.qie". Anything else is not a name. */
export function normalizeQieName(name: string | null | undefined): string | null {
  if (!name) return null;
  const raw = name.trim().toLowerCase();
  const full = raw.endsWith(".qie") ? raw : "";
  return /^[a-z0-9-]{1,63}\.qie$/.test(full) ? full : null;
}
