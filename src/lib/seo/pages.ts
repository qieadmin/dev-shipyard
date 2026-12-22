// Per-path titles and descriptions for canonical tags, Open Graph and JSON-LD.
// Child routes still set document titles; this map keeps crawler tags unique
// even when a page only sets { title }.

import { DOC_NAV } from "@/components/docs/nav";
import { templateLanding } from "@/lib/templates/landing-pages";

export const HOME_TITLE = "DevStation: Your idea. Your app. Any AI.";
export const HOME_DESCRIPTION =
  "Build with our AI or bring your own code from ChatGPT, Claude, Grok or GitHub. Test, deploy and launch your blockchain application in minutes.";

export const SITE_NAME = "DevStation";
export const SITE_TAGLINE = "The AI Developer OS for QIE and Web3";

export type PageSeo = {
  title: string;
  description: string;
  ogType: "website" | "article";
};

const CONSOLE_PAGES: Record<string, PageSeo> = {
  "/learn": {
    title: "DevStation: learn, build and deploy on QIE",
    description:
      "Guided tutorials for QIE: write a contract step by step with AI explanations and quick checks, then deploy it on QIE Testnet. Or start from a template, the editor, or an idea.",
    ogType: "website",
  },
  "/overview": {
    title: "Overview: DevStation",
    description: "DevStation on QIE: deployments, builders, templates and network health.",
    ogType: "website",
  },
  "/start": {
    title: "Start building on QIE: DevStation",
    description:
      "Pick a starter, follow a guide, build an app from an idea or write a contract. Free on QIE Testnet, nothing to install.",
    ogType: "website",
  },
  "/explorer": {
    title: "Explorer: DevStation",
    description:
      "A block explorer for QIE Mainnet and QIE Testnet: blocks, transactions, addresses and tokens.",
    ogType: "website",
  },
  "/activity": {
    title: "Activity: DevStation",
    description: "Recent DevStation deployments and onchain activity on QIE.",
    ogType: "website",
  },
  "/leaderboard": {
    title: "Leaderboard: DevStation",
    description: "Builders ranked from onchain DevStation records on QIE.",
    ogType: "website",
  },
  "/showcase": {
    title: "Showcase: DevStation",
    description: "Live apps built with DevStation on QIE.",
    ogType: "website",
  },
  "/explore": {
    title: "Explore: DevStation",
    description: "Live apps built with DevStation on QIE.",
    ogType: "website",
  },
  "/launchkit/marketplace": {
    title: "Marketplace: DevStation",
    description:
      "Contract templates, apps, agent skills and UI kits from builders on QIE. Buy with QIE or QUSDC, or sell your own.",
    ogType: "website",
  },
  "/launchkit/marketplace/sell": {
    title: "Sell: DevStation Marketplace",
    description: "List a template, app, skill or UI kit on the DevStation Marketplace.",
    ogType: "website",
  },
  "/launchkit/editor": {
    title: "Contract Editor: DevStation",
    description: "Write, compile and deploy Solidity in the browser on QIE.",
    ogType: "website",
  },
  "/launchkit/remix": {
    title: "Remix IDE: DevStation",
    description: "Remix IDE inside DevStation, signing with the DevStation wallet.",
    ogType: "website",
  },
  "/launchkit/ai": {
    title: "Code with AI: DevStation",
    description: "Chat and Agent modes for writing, compiling and deploying contracts on QIE.",
    ogType: "website",
  },
  "/launchkit/deploy": {
    title: "Deploy a Contract: DevStation LaunchKit",
    description: "Deploy a reviewed contract template to QIE from a guided constructor form.",
    ogType: "website",
  },
  "/launchkit/plugins": {
    title: "QIE Apps: DevStation",
    description: "QIEDEX, QIELend, QIE ID and other QIE apps, opened beside the console.",
    ogType: "website",
  },
  "/routebook": {
    title: "Routebook: DevStation",
    description: "Turn any transaction hash into a human-readable execution map.",
    ogType: "website",
  },
  "/routebook/labels": {
    title: "Label Registry: DevStation Routebook",
    description: "Human-readable names for contracts, stored onchain.",
    ogType: "website",
  },
  "/status": {
    title: "Status: DevStation",
    description: "DevStation service status.",
    ogType: "website",
  },
  "/agent": {
    title: "Coding Agent: DevStation",
    description: "Build an app from a prompt, or change a GitHub repository, on QIE.",
    ogType: "website",
  },
  "/hackathons": {
    title: "Hackathons · DevStation",
    description:
      "Hackathons and bounties on the QIE blockchain. Find one, form a team, submit what you deployed and get paid.",
    ogType: "website",
  },
  "/hackathons/projects": {
    title: "Project gallery · DevStation Hackathons",
    description: "Projects submitted to DevStation hackathons on QIE.",
    ogType: "website",
  },
  "/hackathons/teams": {
    title: "Your teams · DevStation Hackathons",
    description: "Teams you belong to for DevStation hackathons.",
    ogType: "website",
  },
  "/hackathons/host": {
    title: "Host a hackathon · DevStation Hackathons",
    description: "Run a hackathon or bounty on QIE with DevStation.",
    ogType: "website",
  },
  "/hackathons/terms": {
    title: "Terms and privacy · DevStation Hackathons",
    description: "Terms and privacy for DevStation Hackathons.",
    ogType: "article",
  },
  "/templates": {
    title: "DevStation templates: build a blockchain app",
    description:
      "Guides for DevStation's ten tested templates: loyalty, tickets, certificates, marketplaces, payments, escrow, voting, games and more.",
    ogType: "website",
  },
  "/remix-plugin": {
    title: "QIE Blockchain Remix Plugin: DevStation",
    description:
      "Compile and deploy Solidity contracts to QIE Blockchain from Remix IDE with the DevStation plugin URL. Official Remix directory listing in progress.",
    ogType: "website",
  },
};

const DOC_PAGES: Record<string, PageSeo> = Object.fromEntries(
  DOC_NAV.flatMap((group) =>
    group.items.map((item) => [
      item.to,
      {
        title:
          item.to === "/docs"
            ? "Introduction · DevStation Docs"
            : `${item.label} · DevStation Docs`,
        description: item.description.replace(/<name>/g, "name"),
        ogType: "article" as const,
      },
    ]),
  ),
);

export function normalisePath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  const trimmed = pathname.split("?")[0]?.split("#")[0] ?? "/";
  return trimmed.length > 1 && trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
}

export function pageSeo(pathname: string): PageSeo {
  const path = normalisePath(pathname);
  if (path === "/") {
    return { title: HOME_TITLE, description: HOME_DESCRIPTION, ogType: "website" };
  }
  if (path.startsWith("/templates/")) {
    const landing = templateLanding(path.slice("/templates/".length));
    if (landing) {
      return { title: landing.title, description: landing.description, ogType: "article" };
    }
  }
  if (CONSOLE_PAGES[path]) return CONSOLE_PAGES[path];
  if (DOC_PAGES[path]) return DOC_PAGES[path];
  if (path.startsWith("/docs/")) {
    return {
      title: "DevStation Docs",
      description:
        "Documentation for DevStation: the console, LaunchKit, the Marketplace, the Coding Agent, Routebook, the explorer and the DevStation CLI.",
      ogType: "article",
    };
  }
  if (path.startsWith("/explorer")) {
    return CONSOLE_PAGES["/explorer"];
  }
  if (path.startsWith("/hackathons")) {
    return CONSOLE_PAGES["/hackathons"];
  }
  const leaf = path.split("/").filter(Boolean).pop() ?? SITE_NAME;
  const label = leaf.replace(/[-_]/g, " ");
  return {
    title: `${label.charAt(0).toUpperCase()}${label.slice(1)}: DevStation`,
    description: HOME_DESCRIPTION,
    ogType: "website",
  };
}

export function breadcrumbItems(
  pathname: string,
  origin: string,
): Array<{ name: string; url: string }> {
  const path = normalisePath(pathname);
  const base = origin.replace(/\/+$/, "");
  const home = { name: "Home", url: `${base}/` };
  if (path === "/") return [home];

  const items = [home];
  if (path === "/docs" || path.startsWith("/docs/")) {
    items.push({ name: "Docs", url: `${base}/docs` });
    if (path !== "/docs") {
      const doc = DOC_NAV.flatMap((g) => g.items).find((i) => i.to === path);
      items.push({ name: doc?.label ?? pageSeo(path).title, url: `${base}${path}` });
    }
    return items;
  }
  if (path === "/templates" || path.startsWith("/templates/")) {
    items.push({ name: "Templates", url: `${base}/templates` });
    if (path !== "/templates") {
      const landing = templateLanding(path.slice("/templates/".length));
      items.push({
        name: landing?.template.name ?? pageSeo(path).title,
        url: `${base}${path}`,
      });
    }
    return items;
  }
  if (path.startsWith("/hackathons")) {
    items.push({ name: "Hackathons", url: `${base}/hackathons` });
    if (path !== "/hackathons") {
      items.push({
        name: pageSeo(path).title.replace(/ · DevStation Hackathons$/, ""),
        url: `${base}${path}`,
      });
    }
    return items;
  }
  items.push({
    name: pageSeo(path)
      .title.replace(/: DevStation.*$/, "")
      .replace(/ · DevStation.*$/, ""),
    url: `${base}${path}`,
  });
  return items;
}
