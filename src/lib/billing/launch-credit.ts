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
