import { describe, expect, it } from "bun:test";
import { parseEther } from "viem";
import { parseQieAmount } from "./drip";
import { faucetConfig } from "./faucet-config";

describe("testnet drip amounts", () => {
  it("keeps a decimal: 0.5 is half a test QIE", () => {
    expect(parseQieAmount("0.5", "1")).toBe(parseEther("0.5"));
    expect(parseQieAmount("0.50", "1")).toBe(parseEther("0.5"));
    expect(parseQieAmount(" 0.5 ", "1")).toBe(parseEther("0.5"));
  });

  it("uses the fallback for a blank, a zero, or text that is not a number", () => {
    expect(parseQieAmount("", "0.5")).toBe(parseEther("0.5"));
    expect(parseQieAmount("   ", "0.5")).toBe(parseEther("0.5"));
    expect(parseQieAmount("0", "0.5")).toBe(parseEther("0.5"));
    expect(parseQieAmount("half", "0.5")).toBe(parseEther("0.5"));
    expect(parseQieAmount(undefined, "200")).toBe(parseEther("200"));
  });

  it("defaults to 0.5 a day, a 200 daily budget, and 100 per wallet", () => {
    const cfg = faucetConfig({} as NodeJS.ProcessEnv);
    expect(cfg.dripWei).toBe(parseEther("0.5"));
    expect(cfg.dailyBudgetWei).toBe(parseEther("200"));
    expect(cfg.maxPerWalletWei).toBe(parseEther("100"));
  });

  it("reads the amounts Juan set, including a decimal drip", () => {
    const cfg = faucetConfig({
      TESTNET_DRIP_QIE: "0.5",
      TESTNET_DRIP_DAILY_BUDGET_QIE: "200",
      TESTNET_DRIP_MAX_PER_WALLET_QIE: "100",
    } as NodeJS.ProcessEnv);
    expect(cfg.dripWei).toBe(parseEther("0.5"));
    expect(cfg.dailyBudgetWei).toBe(parseEther("200"));
    expect(cfg.maxPerWalletWei).toBe(parseEther("100"));
  });
});
