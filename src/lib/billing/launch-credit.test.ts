import { describe, expect, it } from "bun:test";
import {
  QIE_ID_SIGN_IN,
  QIE_ID_UPSELL,
  creditUpsellLink,
  launchDailyGrantCap,
  launchDecision,
  launchGrantCap,
  normalizeQieName,
  resolvedLaunchCaps,
  qieIdLaunchCreditUsd,
  showFreeQwenLine,
  standardLaunchCreditUsd,
} from "./launch-credit";

describe("launch credit amounts", () => {
  it("reads the standard amount from the env, else $5", () => {
    expect(standardLaunchCreditUsd({})).toBe(5);
    expect(standardLaunchCreditUsd({ LAUNCH_CREDIT_USD: "3" })).toBe(3);
    expect(standardLaunchCreditUsd({}, 7)).toBe(7);
    expect(standardLaunchCreditUsd({ LAUNCH_CREDIT_USD: "4" }, 7)).toBe(4);
  });

  it("sizes the QIE ID amount for two builds, never below the standard", () => {
    expect(qieIdLaunchCreditUsd({})).toBe(8);
    expect(qieIdLaunchCreditUsd({ LAUNCH_CREDIT_QIE_ID_USD: "7.5" })).toBe(7.5);
    expect(qieIdLaunchCreditUsd({ LAUNCH_CREDIT_USD: "9", LAUNCH_CREDIT_QIE_ID_USD: "8" })).toBe(9);
  });
});

describe("who gets the QIE ID bonus", () => {
  const amounts = { standardUsd: 5, holderUsd: 8 };

  it("gives a holder enough for two apps, once", () => {
    expect(launchDecision({ ...amounts, qieName: "Alice.qie", alreadyUsd: 0 })).toEqual({
      amountUsd: 8,
      qieName: "alice.qie",
      mode: "claim",
    });
    expect(launchDecision({ ...amounts, qieName: "alice.qie", alreadyUsd: 8 }).mode).toBe("none");
  });

  it("gives everyone else the smaller credit", () => {
    expect(launchDecision({ ...amounts, qieName: null, alreadyUsd: 0 })).toEqual({
      amountUsd: 5,
      qieName: null,
      mode: "claim",
    });
    expect(launchDecision({ ...amounts, qieName: "not a name", alreadyUsd: 0 }).qieName).toBeNull();
  });

  it("tops an existing standard claim up to the holder amount, still one claim", () => {
    expect(launchDecision({ ...amounts, qieName: "ada.qie", alreadyUsd: 5 })).toEqual({
      amountUsd: 8,
      qieName: "ada.qie",
      mode: "top_up",
    });
  });

  it("does not treat a failed lookup as a name", () => {
    expect(normalizeQieName("")).toBeNull();
    expect(normalizeQieName("alice")).toBeNull();
    expect(normalizeQieName("alice.qie.extra")).toBeNull();
  });
});

describe("how many launch credits can be claimed", () => {
  it("defaults to 300 in all and 20 a day, and reads the env", () => {
    expect(launchGrantCap({})).toBe(300);
    expect(launchGrantCap({ LAUNCH_CREDIT_MAX_GRANTS: "5000" })).toBe(5000);
    expect(launchDailyGrantCap({})).toBe(20);
    expect(launchDailyGrantCap({ LAUNCH_CREDIT_DAILY_GRANTS: "25" })).toBe(25);
  });

  it("replaces the old defaults and leaves an admin's own number", () => {
    expect(resolvedLaunchCaps({ launchSlots: 1000, launchDailyGrants: 100 }, {})).toEqual({
      launchSlots: 300,
      launchDailyGrants: 20,
    });
    expect(resolvedLaunchCaps({ launchSlots: 20, launchDailyGrants: null }, {})).toEqual({
      launchSlots: 300,
      launchDailyGrants: 20,
    });
    expect(resolvedLaunchCaps({ launchSlots: 500, launchDailyGrants: 40 }, {})).toEqual({
      launchSlots: 500,
      launchDailyGrants: 40,
    });
    expect(
      resolvedLaunchCaps(
        { launchSlots: 1000, launchDailyGrants: 100 },
        { LAUNCH_CREDIT_MAX_GRANTS: "800", LAUNCH_CREDIT_DAILY_GRANTS: "15" },
      ),
    ).toEqual({ launchSlots: 800, launchDailyGrants: 15 });
  });
});

describe("the free Qwen line", () => {
  it("shows only when Qwen is available and the allowance is more than zero", () => {
    expect(showFreeQwenLine({ allowanceUsd: 0.5, unavailable: [] })).toBe(true);
    expect(showFreeQwenLine({ allowanceUsd: 0, unavailable: [] })).toBe(false);
    expect(showFreeQwenLine({ allowanceUsd: 0.5, unavailable: ["qwen-3.8-27b"] })).toBe(false);
    expect(showFreeQwenLine({ allowanceUsd: null, unavailable: [] })).toBe(false);
  });
});

describe("QIE ID wording", () => {
  it("uses the sign-in label and never a cashtag", () => {
    expect(QIE_ID_SIGN_IN).toBe("Sign in with QIE ID");
    expect(QIE_ID_SIGN_IN).not.toMatch(/Continue with/i);
    expect(QIE_ID_UPSELL).toBe("Get your QIE ID to build 2 apps free");
    expect(`${QIE_ID_SIGN_IN} ${QIE_ID_UPSELL}`).not.toContain("$QIE");
    expect(creditUpsellLink()).toBe(`[${QIE_ID_UPSELL}](https://id.qie.digital)`);
  });
});
