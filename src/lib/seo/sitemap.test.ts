import { describe, expect, it } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { robotsTxt, SITEMAP_LASTMOD, SITEMAP_ROUTES, sitemapUrls, sitemapXml } from "./sitemap";
import { llmsTxt } from "./llms";
import { jsonLdGraph } from "./jsonld";
import { canonicalHref } from "./origin";
import { HOME_FAQS } from "./faqs";

const ROOT = "devstation.online";

/** The route file that serves a path, in the flat file-route layout. */
function routeFileExists(path: string): boolean {
  const dir = join(import.meta.dir, "../../routes");
  if (path === "/") return existsSync(join(dir, "index.tsx"));
  const base = path.slice(1).replace(/\//g, ".");
  return ["", ".index"].some((suffix) => existsSync(join(dir, `${base}${suffix}.tsx`)));
}

describe("sitemap", () => {
  it("lists only pages that exist", () => {
    const featured = new Set(
      SITEMAP_ROUTES.hackathon.filter((p) => /^\/hackathons\/[^/]+$/.test(p)),
    );
    for (const path of Object.values(SITEMAP_ROUTES).flat()) {
      // Featured events are served by the dynamic /hackathons/$id route.
      if (featured.has(path) && !routeFileExists(path)) continue;
      // Template guides are served by the dynamic /templates/$slug route.
      if (/^\/templates\/[^/]+$/.test(path)) {
        expect(
          routeFileExists("/templates/$slug") ||
            existsSync(join(import.meta.dir, "../../routes/templates.$slug.tsx")),
        ).toBe(true);
        continue;
      }
      expect(routeFileExists(path)).toBe(true);
    }
  });

  it("lists each host's own pages at the addresses used there", () => {
    const console = sitemapUrls(`https://console.${ROOT}`, `console.${ROOT}`, ROOT);
    expect(console).toContain(`https://console.${ROOT}/`);
    expect(console).toContain(`https://console.${ROOT}/launchkit/marketplace`);
    expect(console.some((u) => u.includes("/docs"))).toBe(false);

    const docs = sitemapUrls(`https://docs.${ROOT}`, `docs.${ROOT}`, ROOT);
    expect(docs).toContain(`https://docs.${ROOT}/`);
    expect(docs).toContain(`https://docs.${ROOT}/cli/install`);
    expect(docs.some((u) => u.includes("/docs/"))).toBe(false);

    const hack = sitemapUrls(`https://hackathon.${ROOT}`, `hackathon.${ROOT}`, ROOT);
    expect(hack).toContain(`https://hackathon.${ROOT}/`);
    expect(hack.some((u) => u.includes("/hackathons"))).toBe(false);

    const site = sitemapUrls(`https://${ROOT}`, ROOT, ROOT);
    expect(site[0]).toBe(`https://${ROOT}/`);
    expect(site).toContain(`https://${ROOT}/templates`);
    expect(site).toContain(`https://${ROOT}/templates/restaurant-loyalty`);
    expect(site).toContain(`https://${ROOT}/remix-plugin`);
  });

  it("lists every page at its plain path with no root domain", () => {
    const all = sitemapUrls("http://localhost:3000", "localhost:3000", "");
    expect(all).toContain("http://localhost:3000/docs/cli");
    expect(all).toContain("http://localhost:3000/hackathons");
    expect(new Set(all).size).toBe(all.length);
  });

  it("writes valid, escaped XML and a robots file that points at it", () => {
    const xml = sitemapXml(["https://a.test/?x=1&y=2"]);
    expect(xml).toContain("<loc>https://a.test/?x=1&amp;y=2</loc>");
    expect(xml).toContain(`<lastmod>${SITEMAP_LASTMOD}</lastmod>`);
    expect(xml.startsWith('<?xml version="1.0"')).toBe(true);
    const robots = robotsTxt("https://docs.devstation.online/");
    expect(robots).toContain("Sitemap: https://docs.devstation.online/sitemap.xml");
    for (const bot of ["Googlebot", "OAI-SearchBot", "GPTBot", "ClaudeBot", "PerplexityBot"]) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
  });
});

describe("seo extras", () => {
  it("builds a homepage canonical and per-page canonicals", () => {
    expect(canonicalHref("/", "https://devstation.qie.digital")).toBe(
      "https://devstation.qie.digital/",
    );
    expect(canonicalHref("/docs/faq", "https://devstation.qie.digital")).toBe(
      "https://devstation.qie.digital/docs/faq",
    );
  });

  it("serves llms.txt that names DevStation and key docs", () => {
    const text = llmsTxt("https://devstation.qie.digital");
    expect(text.startsWith("# QIE DevStation")).toBe(true);
    expect(text).toContain("https://devstation.qie.digital/docs/quickstart");
    expect(text).toContain("[About QIE Blockchain](https://qie.digital)");
    expect(text).toContain("https://devstation.qie.digital/templates/restaurant-loyalty");
    expect(text).toContain("https://devstation.qie.digital/remix-plugin");
    expect(text).toContain("$50/day");
    expect(text).not.toMatch(/QIE Pass|Galaxi|Sumsub|BitMart|6 chains/i);
    expect(text).not.toMatch(/\$QIE/);
  });

  it("emits valid JSON-LD with FAQPage on pages that show FAQs", () => {
    const home = jsonLdGraph("/", "https://devstation.qie.digital");
    const types = (home["@graph"] as Array<{ "@type": string }>).map((n) => n["@type"]);
    expect(types).toEqual(["Organization", "WebSite", "BreadcrumbList", "FAQPage"]);
    expect(JSON.stringify(home)).toContain(HOME_FAQS[0].q);
    expect(JSON.stringify(home)).not.toMatch(/Juan/i);

    const docs = jsonLdGraph("/docs/quickstart", "https://devstation.qie.digital");
    const docTypes = (docs["@graph"] as Array<{ "@type": string }>).map((n) => n["@type"]);
    expect(docTypes).toEqual(["Organization", "WebSite", "BreadcrumbList"]);

    const loyalty = jsonLdGraph("/templates/restaurant-loyalty", "https://devstation.qie.digital");
    const loyaltyTypes = (loyalty["@graph"] as Array<{ "@type": string }>).map((n) => n["@type"]);
    expect(loyaltyTypes).toContain("FAQPage");
    expect(loyaltyTypes).toContain("SoftwareApplication");
    expect(loyaltyTypes).toContain("HowTo");
  });
});
