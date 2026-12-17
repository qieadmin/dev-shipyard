import { describe, expect, it } from "bun:test";
import { sponsorDailyBudget } from "./wallet.server";

describe("mainnet sponsor daily cap", () => {
  it("defaults to 5 and does not turn the cap off for a bad value", () => {
    expect(sponsorDailyBudget(undefined)).toBe(5);
    expect(sponsorDailyBudget("")).toBe(5);
    expect(sponsorDailyBudget("nope")).toBe(5);
    expect(sponsorDailyBudget("-1")).toBe(5);
    expect(sponsorDailyBudget("0")).toBe(0);
    expect(sponsorDailyBudget("12")).toBe(12);
  });
});
