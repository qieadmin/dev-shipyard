import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { modelAvailability } from "@/lib/agent/providers";
import { accessOf } from "@/lib/db/access.server";
import { ensureLaunchCaps, usageState } from "@/lib/billing/limits.server";
import { qieIdForEmail } from "@/lib/billing/qie-id-credit.server";
import {
  QIE_ID_SITE,
  QIE_ID_UPSELL,
  launchDecision,
  qieIdLaunchCreditUsd,
  standardLaunchCreditUsd,
} from "@/lib/billing/launch-credit";
import { dbConfigured, insert, rpc } from "@/lib/db/admin.server";
import { fail, isAdmin, personOf, requestEmail, requestOwner } from "@/lib/db/request.server";
import { checkRateLimit, clientKeyFromRequest } from "@/lib/rateLimit.server";

// The signed-in account's plan, launch credit and limits: read them, claim
// the launch credit (an amount for a number of accounts, set by an admin), or
// ask for Pro.

const body = z.object({ action: z.enum(["claim", "request_pro"]) });

export const Route = createFileRoute("/api/agent/plan")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const owner = requestOwner(request);
        if (!owner) return fail("no_grant", "Sign in with your email first.", 401);
        try {
          await ensureLaunchCaps().catch(() => undefined);
          const [access, today, qie] = await Promise.all([
            accessOf(owner),
            // What today used, against the limits shown beside it.
            dbConfigured() ? usageState(owner, null).catch(() => null) : null,
            qieIdForEmail(requestEmail(request)).catch(() => ({
              wallet: null,
              name: null,
              unknown: true,
            })),
          ]);
          const standardUsd = standardLaunchCreditUsd(process.env, access.launchCreditUsd);
          const holderUsd = qieIdLaunchCreditUsd(process.env, standardUsd);
          return Response.json({
            ok: true,
            access: {
              ...access,
              // What this account would receive: the QIE ID amount when the
              // linked wallet holds a .qie name, otherwise the standard amount.
              launchCreditUsd: qie.name ? holderUsd : standardUsd,
              qieId: {
                holder: !!qie.name,
                name: qie.name,
                unknown: qie.unknown,
                walletLinked: !!qie.wallet,
                standardUsd,
                holderUsd,
                upsell: QIE_ID_UPSELL,
                upsellUrl: QIE_ID_SITE,
              },
              today: today ? { spent: today.daySpent, runs: today.runsToday } : null,
              models: modelAvailability(),
            },
            admin: isAdmin(owner),
          });
        } catch {
          return fail("db", "Your plan could not be read. Try again in a moment.", 502);
        }
      },

      POST: async ({ request }) => {
        const owner = requestOwner(request);
        if (!owner) return fail("no_grant", "Sign in with your email first.", 401);
        if (!dbConfigured()) return fail("not_configured", "Plans are not set up yet.", 503);
        const parsed = body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return fail("invalid_body", "Malformed request.", 400);
        if (!(await checkRateLimit(`plan:${clientKeyFromRequest(request)}`, 20, 10 * 60_000))) {
          return fail("rate_limited", "Too many requests. Wait a moment.", 429);
        }
        try {
          const email = requestEmail(request);
          if (!email) {
            // A session from before emails were carried: renewing it fixes this.
            return fail("no_grant", "Sign in again to continue.", 401);
          }
          if (parsed.data.action === "claim") {
            // One per person: plus-addressed or dotted variants of the same
            // Gmail inbox count as one. A .qie name raises the amount, once
            // per name and once per account. The grant caps are written first
            // so the claim functions, which read the settings row, see them.
            await ensureLaunchCaps().catch(() => undefined);
            const [current, qie] = await Promise.all([accessOf(owner), qieIdForEmail(email)]);
            const standardUsd = standardLaunchCreditUsd(process.env, current.launchCreditUsd);
            const decision = launchDecision({
              standardUsd,
              holderUsd: qieIdLaunchCreditUsd(process.env, standardUsd),
              qieName: qie.unknown ? null : qie.name,
              alreadyUsd: current.launch,
            });
            if (decision.mode === "none") {
              return fail(
                "already_claimed",
                "Launch credit has already been claimed for this email.",
                409,
              );
            }
            type ClaimResult = { ok: boolean; reason?: string; topped_up?: boolean };
            const result = await rpc<ClaimResult>("claim_launch_credit_v3", {
              p_owner: owner,
              p_identity: personOf(email),
              p_amount: decision.amountUsd,
              p_qie_name: decision.qieName,
            }).catch(async (e: unknown) => {
              // Until supabase/migrations/20261217140000_qie_id_launch_credit.sql
              // is applied, v3 does not exist. A first claim still gets the
              // standard amount through v2, so new accounts are not locked out;
              // the QIE ID bonus waits for the migration.
              const missing =
                e instanceof Error && /PGRST202|claim_launch_credit_v3|404/.test(e.message);
              if (!missing || decision.mode !== "claim") throw e;
              return rpc<ClaimResult>("claim_launch_credit_v2", {
                p_owner: owner,
                p_identity: personOf(email),
              });
            });
            if (!result.ok) {
              const reason = result.reason ?? "unavailable";
              const message =
                reason === "qie_name_used"
                  ? "That QIE ID has already been used for launch credit on another account."
                  : reason === "already_claimed"
                    ? "Launch credit has already been claimed for this email."
                    : reason === "invalid_amount"
                      ? "That launch credit amount is not available."
                      : reason === "daily_cap"
                        ? "Today's launch credits have all been claimed. More open tomorrow at 00:00 UTC."
                        : "All launch credits have been claimed.";
              return fail(reason, message, 409);
            }
          } else {
            await insert(
              "account_plans",
              {
                owner,
                // So the request can be answered: the admin page lists it.
                contact: email,
                pro_requested_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              { upsertOn: "owner" },
            );
          }
          return Response.json({
            ok: true,
            access: { ...(await accessOf(owner)), models: modelAvailability() },
          });
        } catch {
          return fail("db", "That did not go through. Try again in a moment.", 502);
        }
      },
    },
  },
});
