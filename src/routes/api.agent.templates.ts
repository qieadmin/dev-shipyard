import { createFileRoute } from "@tanstack/react-router";
import { dbConfigured } from "@/lib/db/admin.server";
import { fail } from "@/lib/db/request.server";
import { builtinBody, listBuiltinViews } from "@/lib/templates/builtin.server";
import { isBuiltinTemplateId } from "@/lib/templates/builtin-catalog";
import { listTemplates, templateBody, templateView } from "@/lib/templates/templates.server";

// The community templates an admin has put on the Templates tab, for anyone:
//
// GET           community templates, plus the built-in full-stack apps in `builtins`
// GET ?id=<id>  one template's files: {files, dist}, gzipped and base64-encoded
//               id is a community uuid, or a built-in slug such as escrow
//
// Both are public and cached briefly; ?v=<version> names a version, so a
// changed template is fetched afresh.

const ID = /^[0-9a-f-]{36}$/;

export const Route = createFileRoute("/api/agent/templates")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id");
        if (id !== null && isBuiltinTemplateId(id)) {
          const body = builtinBody(id);
          if (!body) return fail("not_found", "That template is gone.", 404);
          return Response.json(
            { ok: true, body },
            { headers: { "cache-control": "public, max-age=300, s-maxage=3600" } },
          );
        }
        const builtins = () => {
          try {
            return listBuiltinViews();
          } catch {
            return [];
          }
        };
        if (!dbConfigured()) {
          return Response.json(
            { ok: true, templates: [], builtins: id === null ? builtins() : [] },
            { headers: { "cache-control": "no-store" } },
          );
        }
        try {
          if (id !== null) {
            if (!ID.test(id)) return fail("invalid_id", "That is not a template.", 400);
            const body = await templateBody(id);
            if (!body) return fail("not_found", "That template is gone.", 404);
            return Response.json(
              { ok: true, body },
              { headers: { "cache-control": "public, max-age=300, s-maxage=3600" } },
            );
          }
          const rows = await listTemplates();
          return Response.json(
            { ok: true, templates: rows.map(templateView), builtins: builtins() },
            { headers: { "cache-control": "public, max-age=30, s-maxage=60" } },
          );
        } catch {
          // The built-in apps are on disk, so a database miss still leaves them.
          if (id === null) {
            return Response.json(
              {
                ok: false,
                reason: "db",
                message: "The templates could not be read just now.",
                builtins: builtins(),
              },
              { status: 502 },
            );
          }
          return fail("db", "The templates could not be read just now.", 502);
        }
      },
    },
  },
});
