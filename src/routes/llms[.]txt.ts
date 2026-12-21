import { createFileRoute } from "@tanstack/react-router";
import { llmsTxt } from "@/lib/seo/llms";
import { requestOrigin } from "@/lib/seo/sitemap";

// /llms.txt: a plain-text brief for generative engines.
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(llmsTxt(requestOrigin(request).origin), {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        }),
    },
  },
});
