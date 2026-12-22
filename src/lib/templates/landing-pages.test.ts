import { describe, expect, it } from "bun:test";
import { BUILTIN_TEMPLATES } from "./builtin-catalog";
import { allTemplateLandings, templateLanding } from "./landing-pages";
import { liveDemoFor } from "./live-demos";

describe("template landing pages", () => {
  it("covers every homepage template with 4–5 FAQs and honest demo status", () => {
    expect(allTemplateLandings()).toHaveLength(BUILTIN_TEMPLATES.length);
    for (const template of BUILTIN_TEMPLATES) {
      const page = templateLanding(template.id);
      expect(page).toBeDefined();
      expect(page!.faqs.length).toBeGreaterThanOrEqual(4);
      expect(page!.faqs.length).toBeLessThanOrEqual(5);
      expect(page!.onChain).toMatch(/chie/);
      expect(page!.title.length).toBeGreaterThan(10);
      expect(page!.description.length).toBeGreaterThan(40);
      const live = liveDemoFor(template.id);
      const demoAnswer = page!.faqs.find((f) => /live demo/i.test(f.q))?.a ?? "";
      if (live) {
        expect(demoAnswer).toContain(live.href.replace("https://", ""));
      } else {
        expect(demoAnswer).not.toMatch(/https:\/\/[a-z0-9-]+\.devstation\.qie\.digital/);
      }
    }
  });

  it("does not invent live URLs for unpublished demos", () => {
    const unpublished = [
      "verified-marketplace",
      "qusdc-payments",
      "escrow",
      "product-authentication",
      "agent-services",
      "community-voting",
      "blockchain-game",
    ];
    for (const slug of unpublished) {
      expect(liveDemoFor(slug)).toBeUndefined();
    }
  });
});
