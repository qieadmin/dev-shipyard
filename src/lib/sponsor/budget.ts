/** Whole native tokens per rolling 24 hours. A blank or non-numeric value
 *  stays at 5, so a bad setting cannot turn the cap off. Zero refuses every
 *  top-up. Mainnet sponsorship always has this ceiling.
 *  Kept out of wallet.server.ts so a test can replace the clients without
 *  hiding this check. */
export function sponsorDailyBudget(raw: string | undefined, fallback = 5): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}
