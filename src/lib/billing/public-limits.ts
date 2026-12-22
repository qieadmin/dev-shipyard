// Public, default usage limits shown on the homepage. These match the
// built-in defaults in billing, launch-credit, free-credit, faucet and
// publish modules. An operator can override them with environment variables.

import { freeCreditCaps } from "@/lib/billing/free-credit";
import { qieIdLaunchCreditUsd, standardLaunchCreditUsd } from "@/lib/billing/launch-credit";
import { DEFAULT_QIE_TOPUP_BONUS_PERCENT } from "@/lib/billing/qie-bonus";
import { MAX_PUBLISH_BYTES, MAX_PUBLISH_FILES } from "@/lib/publish/sites";

export const PUBLIC_LIMITS = {
  launchCreditUsd: 5,
  qieIdLaunchCreditUsd: 8,
  freeRunMaxUsd: 2,
  freeGlobalDailyUsd: 50,
  freeGlobalMonthlyUsd: 600,
  launchGrantCap: 300,
  launchDailyGrantCap: 20,
  freeModelDailyUsd: 0.5,
  paygMinTopUpUsd: 5,
  paygTopUps: [5, 10, 25, 50, 100] as const,
  proPriceUsd: 19,
  proIncludedUsd: 14,
  proFreeDailyUsd: 0.5,
  qieBonusPercent: DEFAULT_QIE_TOPUP_BONUS_PERCENT,
  // Matches DEFAULT_CAPS.publish in lib/records/usage.server.ts.
  publishPerWalletPerDay: 15,
  publishGlobalPerDay: 200,
  maxPublishFiles: MAX_PUBLISH_FILES,
  maxPublishBytes: MAX_PUBLISH_BYTES,
  testnetDripPerWalletQie: 0.5,
  testnetDripDailyBudgetQie: 200,
  testnetDripLifetimeQie: 100,
} as const;

/** Confirm the published homepage figures still match the code defaults. */
export function publicLimitsMatchCodeDefaults(): boolean {
  const free = freeCreditCaps({});
  return (
    standardLaunchCreditUsd({}) === PUBLIC_LIMITS.launchCreditUsd &&
    qieIdLaunchCreditUsd({}) === PUBLIC_LIMITS.qieIdLaunchCreditUsd &&
    free.runUsd === PUBLIC_LIMITS.freeRunMaxUsd &&
    free.dailyUsd === PUBLIC_LIMITS.freeGlobalDailyUsd &&
    free.monthlyUsd === PUBLIC_LIMITS.freeGlobalMonthlyUsd
  );
}
