import { dbConfigured, rpc } from "@/lib/db/admin.server";
import {
  creditPools,
  freeCreditCaps,
  freeRefusalMessage,
  type FreeCreditCaps,
  type FreeRefusal,
} from "./free-credit";

// The database calls behind free-credit.ts. The lock lives in the SQL
// functions, so two server instances cannot both start a free run that the
// cap only has room for once.

export interface FreeSpendView {
  dayUsd: number;
  monthUsd: number;
  dayHeldUsd: number;
  monthHeldUsd: number;
  /** False until the free-credit migration is applied. */
  ready: boolean;
  caps: FreeCreditCaps;
}

type GateOk = { ok: true; free?: boolean; granted?: number };
type GateNo = { ok: false; reason?: string };
type ChargeOk = { ok: true; id?: number; free?: number; allowed?: number };
type ChargeNo = { ok: false; reason?: string };

function missing(error: unknown): boolean {
  return (
    error instanceof Error &&
    /PGRST202|404|begin_free_run|charge_model_call|settle_model_call|free_credit_totals|release_free_run/.test(
      error.message,
    )
  );
}

function reasonOf(raw: string | undefined): FreeRefusal {
  return raw === "month" || raw === "run" ? raw : "day";
}

/** Before a run starts. A purchased-credit run is left alone. */
export async function beginFreeRunFor(
  owner: string,
  pools: { launch: number; claimed: number; spent: number },
): Promise<{ ok: true } | { ok: false; status: 402 | 503; message: string }> {
  if (!creditPools(pools).fromFree) return { ok: true };
  if (!dbConfigured()) return { ok: true };
  const caps = freeCreditCaps();
  try {
    const result = await rpc<GateOk | GateNo>("begin_free_run", {
      p_owner: owner,
      p_day_cap: caps.dailyUsd,
      p_month_cap: caps.monthlyUsd,
      p_run_cap: caps.runUsd,
    });
    if (result && result.ok === false) {
      return {
        ok: false,
        status: 402,
        message: freeRefusalMessage(reasonOf(result.reason), caps.runUsd),
      };
    }
    return { ok: true };
  } catch (error) {
    if (missing(error)) {
      return {
        ok: false,
        status: 503,
        message: "Free usage cannot be checked just now. Try again in a moment.",
      };
    }
    console.error("begin_free_run", error);
    return {
      ok: false,
      status: 503,
      message: "Free usage cannot be checked just now. Try again in a moment.",
    };
  }
}

export interface ReservedCall {
  id: number;
  free: number;
  allowedBilled: number;
}

/** Hold one credit call. Refuses when the free portion does not fit. */
export async function reserveModelCharge(input: {
  owner: string;
  workspace: string;
  model: string;
  premium: boolean;
  turn: string;
  cost: number;
  billed: number;
  floor: number;
  inputTokens: number;
  outputTokens: number;
}): Promise<
  | { ok: true; reserved: ReservedCall }
  | { ok: false; status: 402 | 503; message: string; missing?: boolean }
> {
  const caps = freeCreditCaps();
  try {
    const result = await rpc<ChargeOk | ChargeNo>("charge_model_call", {
      p_owner: input.owner,
      p_workspace: input.workspace,
      p_model: input.model,
      p_premium: input.premium,
      p_turn: input.turn,
      p_cost: input.cost,
      p_billed: input.billed,
      p_floor: input.floor,
      p_input: input.inputTokens,
      p_output: input.outputTokens,
      p_day_cap: caps.dailyUsd,
      p_month_cap: caps.monthlyUsd,
      p_run_cap: caps.runUsd,
    });
    if (!result || result.ok === false) {
      const reason = result && result.ok === false ? result.reason : "day";
      return {
        ok: false,
        status: 402,
        message: freeRefusalMessage(reasonOf(reason), caps.runUsd),
      };
    }
    if (result.id === undefined || result.id === null) {
      return {
        ok: false,
        status: 503,
        message: "This call could not be metered just now. Try again in a moment.",
      };
    }
    return {
      ok: true,
      reserved: {
        id: Number(result.id),
        free: Number(result.free ?? 0),
        allowedBilled: Number(result.allowed ?? input.billed),
      },
    };
  } catch (error) {
    if (missing(error)) {
      return {
        ok: false,
        status: 503,
        message: "Free usage cannot be checked just now. Try again in a moment.",
        missing: true,
      };
    }
    console.error("charge_model_call", error);
    return {
      ok: false,
      status: 503,
      message: "This call could not be metered just now. Try again in a moment.",
    };
  }
}

export async function settleModelCharge(input: {
  id: number;
  cost: number;
  billed: number;
  inputTokens: number;
  outputTokens: number;
}): Promise<void> {
  await rpc("settle_model_call", {
    p_id: input.id,
    p_cost: input.cost,
    p_billed: input.billed,
    p_input: input.inputTokens,
    p_output: input.outputTokens,
  });
}

export async function releaseFreeRun(owner: string, workspace: string): Promise<void> {
  if (!dbConfigured()) return;
  await rpc("release_free_run", { p_owner: owner, p_workspace: workspace }).catch((error) => {
    if (!missing(error)) console.error("release_free_run", error);
  });
}

export async function freeSpendView(): Promise<FreeSpendView> {
  const caps = freeCreditCaps();
  if (!dbConfigured()) {
    return { dayUsd: 0, monthUsd: 0, dayHeldUsd: 0, monthHeldUsd: 0, ready: false, caps };
  }
  try {
    const row = await rpc<{
      day?: number | string;
      month?: number | string;
      day_held?: number | string;
      month_held?: number | string;
    }>("free_credit_totals");
    return {
      dayUsd: Number(row?.day ?? 0),
      monthUsd: Number(row?.month ?? 0),
      dayHeldUsd: Number(row?.day_held ?? 0),
      monthHeldUsd: Number(row?.month_held ?? 0),
      ready: true,
      caps,
    };
  } catch (error) {
    if (!missing(error)) console.error("free_credit_totals", error);
    return { dayUsd: 0, monthUsd: 0, dayHeldUsd: 0, monthHeldUsd: 0, ready: false, caps };
  }
}
