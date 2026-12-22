// Visible FAQ copy, shared by the pages and by FAQPage JSON-LD so the
// structured data cannot drift from what a visitor reads.

import { templateLanding } from "@/lib/templates/landing-pages";

export type FaqEntry = { q: string; a: string };

/** Homepage FAQs: question-shaped, answered in the first sentence. */
export const HOME_FAQS: FaqEntry[] = [
  {
    q: "What is DevStation?",
    a: "DevStation is the AI blockchain app builder for QIE Blockchain. Build with DevStation's AI, or bring code you already have, then test, deploy and launch it on QIE.",
  },
  {
    q: "Do I need to know how to code?",
    a: "No. Describe the idea in your own words, or import code from ChatGPT, Claude, Grok or GitHub. You can still open the console if you want to write Solidity yourself.",
  },
  {
    q: "Is DevStation free?",
    a: "Bring Your Own Code is free: you pay only QIE network gas. Free Starter includes capped AI build credit. After that, Pay-As-You-Go credits start at $5, and Pro is $19 a month. See Pricing on this page.",
  },
  {
    q: "Which networks does DevStation support?",
    a: "QIE Mainnet and QIE Testnet. QIE is the coin used for gas on both networks.",
  },
  {
    q: "What is QIE ID?",
    a: "QIE ID is a readable .qie name for a wallet. Where DevStation asks you to identify a wallet, you sign in with QIE ID. QIE ID holders can get extra launch credit, subject to usage limits.",
  },
  {
    q: "Who owns the apps I build?",
    a: "You do. Your wallet signs the transactions, and published apps stay yours to share.",
  },
];

/** Docs FAQ answers as plain text, matching the visible /docs/faq copy. */
export const DOCS_FAQS: FaqEntry[] = [
  {
    q: "Is DevStation free?",
    a: "The console is free. You pay the network's gas for transactions you send, the price of anything you buy on the Marketplace, and your AI provider for the model calls you make.",
  },
  {
    q: "Do I need to install anything?",
    a: "Not for the console: compiling runs in the browser and deploys go through your wallet. The DevStation CLI is optional, for working on projects on your own machine.",
  },
  {
    q: "Do I need an account?",
    a: "No. Your wallet is your account. Deployments, purchases, listings and your profile belong to it.",
  },
  {
    q: "Which networks are supported?",
    a: "QIE Mainnet and QIE Testnet. See Networks.",
  },
  {
    q: "Where are my deployments stored?",
    a: "In the onchain ProjectRegistry, against the wallet that deployed them. That is why they show up in any browser you connect the wallet in.",
  },
  {
    q: "How are total contracts and builders counted?",
    a: "Total contracts is the ProjectRegistry's onchain counter on each network, added up. Builders is the number of distinct wallets that have recorded a deployment.",
  },
  {
    q: "Where are the apps I build kept?",
    a: "In your browser while you build them. Publish an app, push it to GitHub, or list it on the Marketplace to keep a copy somewhere else.",
  },
  {
    q: "Can a leaderboard position or dashboard stat be faked?",
    a: "No. They are computed from onchain records. Reverted transactions are excluded, and nothing on a profile can be edited by hand.",
  },
  {
    q: "What does DevStation take from a sale?",
    a: "5% of purchases and per-deploy payments. Tips go to the creator in full.",
  },
  {
    q: "Which currencies can I use?",
    a: "QIE and QUSDC, on QIE Mainnet. The creator chooses one per listing.",
  },
  {
    q: "I bought something. Where is it?",
    a: "In your Library on the Marketplace. Access is checked on chain, so it follows your wallet.",
  },
  {
    q: "Does my code leave my machine?",
    a: "Only what is sent to the model provider you chose, as part of the conversation. Sessions, the index and memory stay in the workspace.",
  },
  {
    q: "npm install -g devstation installed something else.",
    a: "That is an unrelated package. Remove it with npm uninstall -g devstation, run hash -r, then install @devstationlabs/cli.",
  },
  {
    q: "Can it push to my repository?",
    a: "No. It can propose a pull request that you approve, but it cannot push or merge on its own.",
  },
];

export function faqsForPath(pathname: string): FaqEntry[] | null {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (path === "/") return HOME_FAQS;
  if (path === "/docs/faq") return DOCS_FAQS;
  if (path.startsWith("/templates/")) {
    return templateLanding(path.slice("/templates/".length))?.faqs ?? null;
  }
  return null;
}
