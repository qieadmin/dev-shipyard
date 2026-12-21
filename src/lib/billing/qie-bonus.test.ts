import { describe, expect, it } from "bun:test";
import { DEFAULT_QIE_TOPUP_BONUS_PERCENT, qieBonusCreditUsd } from "./qie-bonus";

describe("QIE coin top-up bonus", () => {
  it("adds the default 20% as extra build credit", () => {
    expect(DEFAULT_QIE_TOPUP_BONUS_PERCENT).toBe(20);
    expect(qieBonusCreditUsd(10, 20)).toBe(12);
    expect(qieBonusCreditUsd(50, 20)).toBe(60);
    expect(qieBonusCreditUsd(5, 20)).toBe(6);
  });
});
