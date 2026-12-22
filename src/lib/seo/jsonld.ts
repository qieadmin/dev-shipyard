// JSON-LD for search and answer engines. One @graph per page: Organization,
// WebSite, BreadcrumbList, and FAQPage when that page shows FAQs.

import { templateLanding } from "@/lib/templates/landing-pages";
import { faqsForPath } from "./faqs";
import { breadcrumbItems, normalisePath, pageSeo, SITE_NAME } from "./pages";

export function jsonLdGraph(pathname: string, origin: string) {
  const base = origin.replace(/\/+$/, "");
  const seo = pageSeo(pathname);
  const path = normalisePath(pathname);
  const canonical = path === "/" ? `${base}/` : `${base}${path}`;
  const orgId = `${base}/#organization`;
  const siteId = `${base}/#website`;

  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": orgId,
      name: SITE_NAME,
      alternateName: "QIE DevStation",
      url: `${base}/`,
      logo: `${base}/icon-512.png`,
      description:
        "DevStation is the AI developer OS for QIE Blockchain. Describe an app and DevStation writes, tests and helps you launch it.",
    },
    {
      "@type": "WebSite",
      "@id": siteId,
      name: SITE_NAME,
      alternateName: "QIE DevStation",
      url: `${base}/`,
      description: seo.description,
      publisher: { "@id": orgId },
      inLanguage: "en",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbItems(pathname, base).map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.name,
        item: item.url,
      })),
    },
  ];

  const faqs = faqsForPath(pathname);
  if (faqs) {
    graph.push({
      "@type": "FAQPage",
      url: canonical,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }

  if (path.startsWith("/templates/")) {
    const landing = templateLanding(path.slice("/templates/".length));
    if (landing) {
      graph.push({
        "@type": "SoftwareApplication",
        name: `${landing.template.name} · DevStation`,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
        url: canonical,
        description: landing.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      });
      graph.push({
        "@type": "HowTo",
        name: landing.query,
        description: landing.whatItDoes,
        step: landing.howToSteps.map((text, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          text,
        })),
      });
    }
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
