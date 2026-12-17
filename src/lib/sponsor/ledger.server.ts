// What DevStation's paying wallets (the mainnet gas sponsor and the testnet
// faucet) have sent in the last 24 hours: the source of truth for their
// budgets and for "one per wallet per day".
//
// Every send is reserved here BEFORE it is broadcast, with compare-and-swap
// on one document per paying wallet (doc-store.server.ts), so concurrent
// requests on any number of function instances see each other: two cannot
// both pass the budget with the same headroom. A reservation whose send fails
// is released; one whose instance dies mid-send stays, and counts as spent
// until it ages out. That errs towards refusing, never towards overspending.
//
// The explorer's history (spend.server.ts) is a second, independent reading:
// the stricter of the two applies. It covers sends from before this ledger
// existed and anything sent from the wallet by other means.
//
// No store, or a store that keeps failing: nothing is sent (fail closed).

import { docStore, UNCHANGED } from "@/lib/records/doc-store.server";

const DAY_MS = 24 * 60 * 60 * 1000;
/** A document this full means something is wrong: refuse rather than grow. */
export const MAX_ENTRIES = 5_000;

export interface LedgerEntry {
  id: string;
  /** ms since epoch. */
  at: number;
  /** Recipient, lower case. */
  to: string;
  /** Wei, as a decimal string (JSON has no bigint). */
  wei: string;
  /** reserved: held before the send, and while a sent transaction has no
   *  receipt yet (with its hash); sent: confirmed on chain. Both count. */
  state: "reserved" | "sent";
  hash?: string;
}

export interface LedgerDoc {
  entries: LedgerEntry[];
  /** Wei this payer has committed to each recipient, ever. Entries age out
   *  of the 24h window; this does not. Decimal strings. */
  lifetime?: Record<string, string>;
}

export type ReserveRefusal = "recipient" | "budget" | "full" | "lifetime";

export interface ReserveRequest {
  to: string;
  wei: bigint;
  /** The most the window may hold, this send included. */
  budgetWei: bigint;
  /** Spend other evidence (the explorer) shows for the window: the ledger's
   *  own sum is raised to at least this. */
  floorSpentWei?: bigint;
  /** Recipients other evidence shows were paid in the window. */
  otherRecipients?: ReadonlySet<string>;
  /** The most this payer may ever send to one recipient. Omit for no
   *  lifetime cap (the mainnet gas sponsor). */
  maxPerWalletWei?: bigint;
  now?: number;
  id: string;
}

/** Entries still inside the 24h window. */
export function liveEntries(doc: LedgerDoc | null, now = Date.now()): LedgerEntry[] {
  return (doc?.entries ?? []).filter((e) => now - e.at < DAY_MS);
}

export function spentWei(entries: LedgerEntry[]): bigint {
  return entries.reduce((sum, e) => sum + BigInt(e.wei), 0n);
}

function lifetimeMap(doc: LedgerDoc | null): Record<string, string> {
  return { ...(doc?.lifetime ?? {}) };
}

function addLifetime(
  map: Record<string, string>,
  to: string,
  delta: bigint,
): Record<string, string> {
  const next = BigInt(map[to] ?? "0") + delta;
  const copy = { ...map };
  if (next <= 0n) delete copy[to];
  else copy[to] = next.toString();
  return copy;
}

/** Wei this payer has already committed to one recipient, including sends
 *  whose 24h ledger entry has aged out. */
export function lifetimeWei(doc: LedgerDoc | null, to: string): bigint {
  return BigInt(doc?.lifetime?.[to.toLowerCase()] ?? "0");
}

/** Pure: reserve one send against the window, or say why not. */
export function decideReserve(
  doc: LedgerDoc | null,
  req: ReserveRequest,
): { doc: LedgerDoc; refused: null } | { doc: null; refused: ReserveRefusal } {
  const now = req.now ?? Date.now();
  const entries = liveEntries(doc, now);
  const to = req.to.toLowerCase();
  // The lifetime cap is checked first: a wallet that has had its share is
  // told that, even when today's entry would also refuse it.
  if (
    req.maxPerWalletWei !== undefined &&
    lifetimeWei(doc, to) + req.wei > req.maxPerWalletWei
  ) {
    return { doc: null, refused: "lifetime" };
  }
  if (entries.some((e) => e.to === to) || req.otherRecipients?.has(to)) {
    return { doc: null, refused: "recipient" };
  }
  if (entries.length >= MAX_ENTRIES) return { doc: null, refused: "full" };
  const ledgerSpent = spentWei(entries);
  const floor = req.floorSpentWei ?? 0n;
  const spent = ledgerSpent > floor ? ledgerSpent : floor;
  if (req.wei <= 0n || spent + req.wei > req.budgetWei) return { doc: null, refused: "budget" };
  const lifetime =
    req.maxPerWalletWei !== undefined
      ? addLifetime(lifetimeMap(doc), to, req.wei)
      : doc?.lifetime;
  return {
    doc: {
      entries: [
        ...entries,
        { id: req.id, at: now, to, wei: req.wei.toString(), state: "reserved" },
      ],
      ...(lifetime ? { lifetime } : {}),
    },
    refused: null,
  };
}

/** Pure: mark a reservation sent (with its hash), note the hash of a send
 *  still waiting for its receipt (`pending`: it stays reserved), or drop it
 *  (the send is known not to have gone out). */
export function settle(
  doc: LedgerDoc | null,
  id: string,
  outcome: { hash: string; pending?: boolean } | "released",
  now = Date.now(),
): LedgerDoc {
  const entries = liveEntries(doc, now);
  // The lifetime map exists only for the testnet drip. The mainnet gas
  // sponsor never sets one, and settling a send must not add an empty one.
  let lifetime = doc?.lifetime;
  if (outcome === "released") {
    const entry = entries.find((e) => e.id === id);
    if (entry && lifetime) lifetime = addLifetime(lifetime, entry.to, -BigInt(entry.wei));
    const kept = entries.filter((e) => e.id !== id);
    return lifetime ? { entries: kept, lifetime } : { entries: kept };
  }
  const state: "reserved" | "sent" = outcome.pending ? "reserved" : "sent";
  const next = entries.map((e) => (e.id === id ? { ...e, state, hash: outcome.hash } : e));
  return lifetime ? { entries: next, lifetime } : { entries: next };
}

export type ReserveResult =
  | { ok: true; id: string }
  | { ok: false; reason: ReserveRefusal | "unavailable" };

const ledgerKey = (chainId: number, payer: string) => `ledger/${chainId}/${payer.toLowerCase()}`;

export interface Ledger {
  reserve(req: Omit<ReserveRequest, "id" | "now">): Promise<ReserveResult>;
  confirm(id: string, hash: string): Promise<void>;
  /** A send that may have gone out: keep it reserved, with its hash. */
  pending(id: string, hash: string): Promise<void>;
  release(id: string): Promise<void>;
  /** What the window holds now (null when the store is unavailable). */
  read(): Promise<{ spentWei: bigint; recipients: Set<string> } | null>;
}

/** The ledger of one paying wallet on one chain. */
export function ledgerFor(chainId: number, payer: `0x${string}`): Ledger {
  const key = ledgerKey(chainId, payer);
  const store = () => docStore("sponsor-ledger");
  return {
    async reserve(req) {
      const s = await store();
      if (!s) {
        console.error("[devstation] no ledger store: paid send refused (fails closed)");
        return { ok: false, reason: "unavailable" };
      }
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      let refused: ReserveRefusal | null = null;
      try {
        await s.updateIf<LedgerDoc>(key, (doc) => {
          const r = decideReserve(doc, { ...req, id });
          refused = r.refused;
          return r.doc ?? UNCHANGED;
        });
      } catch (err) {
        console.error("[devstation] ledger reserve failed:", err);
        return { ok: false, reason: "unavailable" };
      }
      return refused ? { ok: false, reason: refused } : { ok: true, id };
    },
    async confirm(id, hash) {
      const s = await store();
      await s
        ?.update<LedgerDoc>(key, (doc) => settle(doc, id, { hash }))
        .catch((err) => console.error("[devstation] ledger confirm failed:", err));
    },
    async pending(id, hash) {
      const s = await store();
      await s
        ?.update<LedgerDoc>(key, (doc) => settle(doc, id, { hash, pending: true }))
        .catch((err) => console.error("[devstation] ledger pending failed:", err));
    },
    async release(id) {
      const s = await store();
      await s
        ?.update<LedgerDoc>(key, (doc) => settle(doc, id, "released"))
        .catch((err) => console.error("[devstation] ledger release failed:", err));
    },
    async read() {
      const s = await store();
      if (!s) return null;
      const entries = liveEntries(await s.get<LedgerDoc>(key));
      return { spentWei: spentWei(entries), recipients: new Set(entries.map((e) => e.to)) };
    },
  };
}

/** Pure: take one slot of an account's longer-term allowance (e.g. five
 *  sponsored deploys in 30 days), or refuse. Timestamps in ms. */
export function decideHistorySlot(
  doc: { at: number[] } | null,
  limit: { max: number; windowMs: number },
  now = Date.now(),
): { doc: { at: number[] }; refused: false } | { doc: null; refused: true } {
  const at = (doc?.at ?? []).filter((t) => now - t < limit.windowMs);
  if (at.length >= limit.max) return { doc: null, refused: true };
  return { doc: { at: [...at, now] }, refused: false };
}

/** An account's longer-term allowance for a paid service, shared by every
 *  instance. Fails closed: no store, or a failing one, refuses. */
export async function takeHistorySlot(
  service: string,
  chainId: number,
  account: string,
  limit: { max: number; windowMs: number },
): Promise<
  { ok: true; release: () => Promise<void> } | { ok: false; reason: "limit" | "unavailable" }
> {
  const s = await docStore("sponsor-ledger");
  if (!s) return { ok: false, reason: "unavailable" };
  const key = `history/${service}/${chainId}/${account.toLowerCase()}`;
  let refused = false;
  let taken = 0;
  try {
    await s.updateIf<{ at: number[] }>(key, (doc) => {
      const now = Date.now();
      const r = decideHistorySlot(doc, limit, now);
      refused = r.refused;
      taken = now;
      return r.doc ?? UNCHANGED;
    });
  } catch (err) {
    console.error("[devstation] account history failed:", err);
    return { ok: false, reason: "unavailable" };
  }
  if (refused) return { ok: false, reason: "limit" };
  return {
    ok: true,
    release: async () => {
      await s
        .update<{ at: number[] }>(key, (doc) => ({
          at: (doc?.at ?? []).filter((t) => t !== taken),
        }))
        .catch(() => undefined);
    },
  };
}
