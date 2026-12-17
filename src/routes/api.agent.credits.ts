import { createFileRoute } from "@tanstack/react-router";
import { accessOf } from "@/lib/db/access.server";
import { dbConfigured, rpc } from "@/lib/db/admin.server";
import { fail, requestEmail, requestOwner } from "@/lib/db/request.server";
import { qieIdForEmail } from "@/lib/billing/qie-id-credit.server";
import {
  QIE_ID_SITE,
  QIE_ID_UPSELL,
  qieIdLaunchCreditUsd,
  standardLaunchCreditUsd,
} from "@/lib/billing/launch-credit";
import { checkRateLimit } from "@/lib/rateLimit.server";

// The signed-in account's credit and usage (routes/credits.tsx): the balance
// and plan, and its model calls for the last 7, 30 or 90 days.

export const Route = createFileRoute("/api/agent/credits")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const owner = requestOwner(request);
        if (!owner) return fail("no_grant", "Sign in with your email first.", 401);
        if (!dbConfigured()) return fail("not_configured", "Credits are not set up yet.", 503);
        if (!(await checkRateLimit(`credits:${owner}`, 120, 10 * 60_000))) {
          return fail("rate_limited", "Too many requests. Wait a moment.", 429);
        }
        const asked = Number(new URL(request.url).searchParams.get("days"));
        const days = [7, 30, 90].includes(asked) ? asked : 30;
        try {
          const [base, usage, qie] = await Promise.all([
            accessOf(owner),
            rpc<Record<string, unknown>>("account_usage", { p_owner: owner, p_days: days }),
            qieIdForEmail(requestEmail(request)).catch(() => ({
              wallet: null,
              name: null,
              unknown: true,
            })),
          ]);
          // The same QIE ID fields as /api/agent/plan, so the credits page can
          // show the QIE ID launch credit and the upsell.
          const standardUsd = standardLaunchCreditUsd(process.env, base.launchCreditUsd);
          const holderUsd = qieIdLaunchCreditUsd(process.env, standardUsd);
          const access = {
            ...base,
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
          };
          return Response.json(
            { ok: true, access, usage },
            { headers: { "cache-control": "no-store" } },
          );
        } catch {
          return fail("db", "Your usage could not be read just now.", 502);
        }
      },
    },
  },
});
