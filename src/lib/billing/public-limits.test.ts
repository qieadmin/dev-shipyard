import { describe, expect, it } from "bun:test";
import { DEFAULT_CAPS } from "@/lib/records/usage.server";
import { faucetConfig } from "@/lib/sponsor/faucet-config";
import { PUBLIC_LIMITS, publicLimitsMatchCodeDefaults } from "./public-limits";

describe("public homepage limits", () => {
  it("matches the billing and free-credit defaults", () => {
    expect(publicLimitsMatchCodeDefaults()).toBe(true);
    expect(PUBLIC_LIMITS.freeGlobalDailyUsd).toBe(50);
    expect(PUBLIC_LIMITS.freeGlobalMonthlyUsd).toBe(600);
    expect(PUBLIC_LIMITS.freeRunMaxUsd).toBe(2);
    expect(PUBLIC_LIMITS.proPriceUsd).toBe(19);
    expect(PUBLIC_LIMITS.proIncludedUsd).toBe(14);
    expect(PUBLIC_LIMITS.qieBonusPercent).toBe(20);
  });

  it("matches publish and testnet faucet defaults", () => {
    expect(PUBLIC_LIMITS.publishPerWalletPerDay).toBe(DEFAULT_CAPS.publish.perWallet as 15);
    expect(PUBLIC_LIMITS.publishGlobalPerDay).toBe(DEFAULT_CAPS.publish.global as 200);
    const faucet = faucetConfig({});
    expect(faucet.dripWei).toBe(500000000000000000n);
    expect(faucet.dailyBudgetWei).toBe(200n * 10n ** 18n);
    expect(faucet.maxPerWalletWei).toBe(100n * 10n ** 18n);
  });
});
