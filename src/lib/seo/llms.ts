// /llms.txt: a plain-language brief for generative engines, with the pages
// those systems should cite.

import { DOC_NAV } from "@/components/docs/nav";

export function llmsTxt(origin: string): string {
  const base = origin.replace(/\/+$/, "");
  const docs = DOC_NAV.flatMap((group) =>
    group.items.map(
      (item) =>
        `- [${item.label}](${base}${item.to}): ${item.description.replace(/<name>/g, "name")}`,
    ),
  );

  return [
    "# QIE DevStation",
    "",
    "> DevStation is the AI developer OS for QIE Blockchain. Build with DevStation's AI, or import code from ChatGPT, Claude, Grok or GitHub, then test, deploy and launch on QIE. QIE is the coin. QIE ID is a readable .qie name for a wallet. Sign in with QIE ID where a name is needed.",
    "",
    "DevStation is built for people with an idea and for developers who want a console. It covers the Coding Agent, LaunchKit, the contract editor, Remix IDE, Routebook, a QIE explorer, the Marketplace, hackathons and the DevStation CLI. Public pages do not require a login.",
    "",
    "## Product",
    "",
    `- [Home](${base}/): What DevStation does, who it is for, and how to start.`,
    `- [Pricing](${base}/#pricing): Bring Your Own Code is free. Free Starter includes capped AI credit. Pay-As-You-Go credits start at $5. Pro is $19 a month. Paying in QIE coins adds 20% bonus credits.`,
    `- [Start](${base}/start): Pick a starter, follow a guide, or build from an idea.`,
    `- [Learn](${base}/learn): Guided tutorials for QIE.`,
    `- [Coding Agent](${base}/agent): Build an app from a prompt.`,
    `- [Explore](${base}/explore): Live apps built with DevStation.`,
    `- [Showcase](${base}/showcase): Live apps built with DevStation.`,
    `- [Marketplace](${base}/launchkit/marketplace): Templates, apps, skills and UI kits.`,
    `- [Explorer](${base}/explorer): Blocks, transactions, addresses and tokens on QIE.`,
    `- [Hackathons](${base}/hackathons): Hackathons and bounties on QIE.`,
    "",
    "## Docs",
    "",
    ...docs,
    "",
    "## Optional",
    "",
    `- [About QIE Blockchain](https://qie.digital)`,
    `- [llms.txt](${base}/llms.txt)`,
    `- [Sitemap](${base}/sitemap.xml)`,
    "",
  ].join("\n");
}
