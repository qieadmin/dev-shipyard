import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { ratesFor } from "@/lib/agent/pricing";
import {
  FREE_PAUSED_DAY,
  FREE_PAUSED_MONTH,
  FreeCreditBook,
  capOutputTokens,
  creditPools,
  freeCreditCaps,
  freeRefusalMessage,
  splitCharge,
} from "./free-credit";

const day = 0;
const month = 0;
const caps = { dailyUsd: 50, monthlyUsd: 600, runUsd: 2 };

describe("free credit caps", () => {
  it("defaults to $50 a day, $600 a month, and $2 a run", () => {
    expect(freeCreditCaps({})).toEqual({ dailyUsd: 50, monthlyUsd: 600, runUsd: 2 });
    expect(
      freeCreditCaps({
        FREE_CREDIT_GLOBAL_DAILY_USD: "12.5",
        FREE_CREDIT_GLOBAL_MONTHLY_USD: "80",
        FREE_RUN_MAX_USD: "1.25",
      }),
    ).toEqual({ dailyUsd: 12.5, monthlyUsd: 80, runUsd: 1.25 });
    expect(freeCreditCaps({ FREE_CREDIT_GLOBAL_DAILY_USD: "nope" }).dailyUsd).toBe(50);
  });

  it("spends purchased credit before launch credit", () => {
    expect(creditPools({ launch: 5, claimed: 25, spent: 4 })).toMatchObject({
      purchasedLeft: 16,
      launchLeft: 5,
      fromFree: false,
    });
    expect(creditPools({ launch: 5, claimed: 5, spent: 1 })).toMatchObject({
      purchasedLeft: 0,
      launchLeft: 4,
      fromFree: true,
    });
    expect(splitCharge(1, 5, 3)).toEqual({ fromPurchased: 1, fromFree: 2 });
    expect(splitCharge(10, 5, 3)).toEqual({ fromPurchased: 3, fromFree: 0 });
  });

  it("shrinks a call so it cannot cost more than the free room", () => {
    const rates = { input: 3, output: 15, cacheRead: 0, cacheWrite: 0 };
    // $2 billed at 1x: input of 100k tokens is $0.30, so output fits in the rest.
    const fitted = capOutputTokens({
      inputTokens: 100_000,
      requestedOutput: 1_000_000,
      rates,
      markup: 1,
      budgetUsd: 2,
    });
    expect(fitted).toBe(Math.floor(((2 - 0.3) * 1e6) / 15));
    expect(
      capOutputTokens({
        inputTokens: 1_000_000,
        requestedOutput: 100,
        rates,
        markup: 1,
        budgetUsd: 2,
      }),
    ).toBeNull();
    expect(freeRefusalMessage("day", 2)).toBe(FREE_PAUSED_DAY);
    expect(freeRefusalMessage("month", 2)).toBe(FREE_PAUSED_MONTH);
    expect(freeRefusalMessage("run", 2)).toContain("2.00");
  });
});

describe("free credit is reserved one run at a time", () => {
  const book = () => {
    const b = new FreeCreditBook(caps);
    b.balances.set("0xfree", { launch: 100, purchased: 0 });
    b.balances.set("0xpaid", { launch: 5, purchased: 40 });
    return b;
  };

  it("stops a free run at $2 and does not stop a purchased one", async () => {
    const b = book();
    expect(await b.begin("0xpaid", day, day, month)).toEqual({ ok: true, free: false });
    const paid = await b.charge({
      owner: "0xpaid",
      turn: "w:1",
      billed: 8,
      floor: 0.1,
      now: day,
      dayStart: day,
      monthStart: month,
    });
    expect(paid).toMatchObject({ ok: true, free: 0, allowedBilled: 8 });

    expect(await b.begin("0xfree", day, day, month)).toEqual({ ok: true, free: true });
    const first = await b.charge({
      owner: "0xfree",
      turn: "w:1",
      billed: 8,
      floor: 0.1,
      now: day,
      dayStart: day,
      monthStart: month,
    });
    expect(first).toMatchObject({ ok: true, free: 2, allowedBilled: 2 });
    const again = await b.charge({
      owner: "0xfree",
      turn: "w:1",
      billed: 1,
      floor: 0.01,
      now: day,
      dayStart: day,
      monthStart: month,
    });
    expect(again).toMatchObject({ ok: false, reason: "run" });
  });

  it("gives the unused hold back when the call costs less, then when the run ends", async () => {
    const b = book();
    await b.begin("0xfree", day, day, month);
    const held = await b.charge({
      owner: "0xfree",
      turn: "app:1",
      billed: 2,
      floor: 0.01,
      now: day,
      dayStart: day,
      monthStart: month,
    });
    if (!held.ok) throw new Error("expected a hold");
    b.settle(held.index, "app:1", 0.25);
    const more = await b.charge({
      owner: "0xfree",
      turn: "app:1",
      billed: 1,
      floor: 0.01,
      now: day,
      dayStart: day,
      monthStart: month,
    });
    expect(more).toMatchObject({ ok: true });
    b.release("0xfree", "app");
    // The day's actual spend is under the cap, and the hold no longer blocks it.
    expect(b.totals(day, day, month).day).toBeLessThan(2);
    const next = await b.begin("0xfree", day, day, month);
    expect(next).toEqual({ ok: true, free: true });
  });

  it("does not let concurrent free runs walk past the daily cap", async () => {
    const b = book();
    const starts = await Promise.all(
      Array.from({ length: 40 }, () => b.begin("0xfree", day, day, month)),
    );
    const opened = starts.filter((r) => r.ok && r.free).length;
    expect(opened).toBe(25);
    const paused = starts.filter((r) => !r.ok);
    expect(paused.length).toBe(15);
    expect(paused.every((r) => !r.ok && r.reason === "day")).toBe(true);
  });

  it("a monthly cap pauses free builds even when the day still has room", async () => {
    const b = new FreeCreditBook({ dailyUsd: 50, monthlyUsd: 2, runUsd: 2 });
    b.balances.set("0xfree", { launch: 100, purchased: 0 });
    expect(await b.begin("0xfree", day, day, month)).toEqual({ ok: true, free: true });
    expect(await b.begin("0xfree", day, day, month)).toEqual({ ok: false, reason: "month" });
  });

  it("refuses a call whose input alone does not fit in the free run", async () => {
    const b = book();
    await b.begin("0xfree", day, day, month);
    const refused = await b.charge({
      owner: "0xfree",
      turn: "w:9",
      billed: 8,
      floor: 3,
      now: day,
      dayStart: day,
      monthStart: month,
    });
    expect(refused).toEqual({ ok: false, reason: "run" });
  });
});

describe("the migration locks free spend", () => {
  it("holds one advisory lock and stores the free portion on the usage row", () => {
    const sql = readFileSync("supabase/migrations/20261217160000_free_credit_caps.sql", "utf8");
    expect(sql).toContain("pg_advisory_xact_lock(424243)");
    expect(sql).toContain("free_billed_usd");
    expect(sql).toContain("launch_slots = 300");
    expect(sql).toContain("launch_daily_grants = 20");
    expect(sql).toContain("greatest(0, 300 -");
  });
});

describe("rates used to fit a call", () => {
  it("reads a real model rate", () => {
    expect(ratesFor("claude-sonnet-5").output).toBeGreaterThan(0);
  });
});
