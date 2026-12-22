// Indexable landing-page copy for the ten homepage templates. Each page
// answers a real builder question and never invents a live demo URL.

import type { FaqEntry } from "@/lib/seo/faqs";
import { BUILTIN_TEMPLATES, builtinTemplate, type BuiltinTemplate } from "./builtin-catalog";
import { demoSlotFor, liveDemoFor } from "./live-demos";

export type TemplateLanding = {
  slug: string;
  template: BuiltinTemplate;
  title: string;
  description: string;
  query: string;
  audience: string;
  whatItDoes: string;
  onChain: string;
  howToSteps: string[];
  faqs: FaqEntry[];
};

const BUILD_STEPS = [
  "Open the template in DevStation and describe any changes in ordinary words, or import code from ChatGPT, Claude, Grok or GitHub.",
  "DevStation writes or adapts the Solidity contract, the tests and the page, then compiles and tests them.",
  "Preview the app on QIE Testnet. Testnet gas is free within the faucet caps.",
  "When you are ready, deploy to QIE Mainnet with your own wallet. You sign every mainnet transaction yourself.",
  "Publish the page at a *.devstation.qie.digital address and share it.",
];

function demoFaq(slug: string, liveName?: string): FaqEntry {
  const live = liveDemoFor(slug);
  if (live) {
    return {
      q: "Is there a live demo I can try?",
      a: `Yes. Open the live ${liveName ?? live.name} demo at ${live.href.replace("https://", "")}. No account is required.`,
    };
  }
  const slot = demoSlotFor(slug);
  if (slot) {
    return {
      q: "Is there a live demo I can try?",
      a: `A public demo is not live yet. The address ${slot.host} is reserved and will be linked from this page when it is published. Until then, build the template in DevStation and preview it on QIE Testnet.`,
    };
  }
  return {
    q: "Is there a live demo I can try?",
    a: "A public demo for this template is not published yet. Build it in DevStation and preview it on QIE Testnet. This page will link a live address only after that demo is actually online.",
  };
}

const PAGES: Record<string, Omit<TemplateLanding, "slug" | "template">> = {
  "restaurant-loyalty": {
    title: "How to build a blockchain loyalty programme: DevStation",
    description:
      "Build a restaurant, retail or hotel loyalty programme without coding. Customers keep points in their QIE Wallet, and anyone can check a balance on QIE Blockchain.",
    query: "How to build a blockchain loyalty programme",
    audience: "Restaurants, retailers, hotels and other businesses that reward repeat customers.",
    whatItDoes:
      "The restaurant issues loyalty points when a customer pays. The customer holds those points in their own QIE Wallet and can redeem them for a reward. Staff and customers can both see the balance.",
    onChain:
      "Point balances, issues and redemptions are recorded on QIE Blockchain (pronounced “chie”). The restaurant cannot quietly rewrite a customer's points, and the customer keeps the points if they change phones.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "How do I build a blockchain loyalty programme without coding?",
        a: "Open this template in DevStation, describe your rewards in ordinary words, and let DevStation write the contract, tests and page. You can also paste code from ChatGPT and deploy it here.",
      },
      {
        q: "Where do the loyalty points live?",
        a: "In the customer's QIE Wallet, recorded on QIE Blockchain. The restaurant issues and the customer redeems; anyone can check a balance.",
      },
      {
        q: "Do I need to set up an RPC or a browser wallet plugin?",
        a: "No. DevStation compiles and deploys for you. On QIE Mainnet you still sign with your own wallet; DevStation never holds mainnet keys.",
      },
      demoFaq("restaurant-loyalty", "restaurant loyalty"),
    ],
  },
  "event-tickets": {
    title: "How to build blockchain event tickets: DevStation",
    description:
      "Create event tickets that guests hold in their own wallet, with a one-time door check on QIE Blockchain. Build the app in DevStation without complicated setup.",
    query: "How to build blockchain event tickets",
    audience:
      "Event organisers, venues and community hosts who need tickets that are hard to copy.",
    whatItDoes:
      "An organiser names a gathering and sets supply and price. Guests buy tickets into their wallet. At the door, staff check each ticket once against the on-chain record.",
    onChain:
      "The gathering, ticket ownership and the one-time check-in are recorded on QIE Blockchain (pronounced “chie”). A copied screenshot is not a second ticket.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "How do blockchain event tickets stop copies?",
        a: "Each ticket is held by a wallet and can be checked in only once. Door staff check the on-chain record, not a screenshot.",
      },
      {
        q: "Can I build a ticketing app without coding?",
        a: "Yes. Start from this template in DevStation, or import code you already wrote with ChatGPT, Claude or Grok, then test and publish.",
      },
      {
        q: "Who pays gas for a ticket sale?",
        a: "On QIE Testnet, gas is free within the faucet caps. On QIE Mainnet the buyer or organiser pays mainnet QIE gas, and their own wallet signs the transaction.",
      },
      demoFaq("event-tickets", "event tickets"),
    ],
  },
  "verifiable-certificates": {
    title: "How to create verifiable digital certificates: DevStation",
    description:
      "Issue digital certificates that graduates can share and employers can check. Build the app in DevStation, with records on QIE Blockchain.",
    query: "How to create verifiable digital certificates",
    audience:
      "Schools, universities, training providers and employers who need to check a credential.",
    whatItDoes:
      "An issuer writes a certificate for a recipient. The graduate shares a link or certificate number. Anyone can check who issued it, who received it, and whether it is still valid.",
    onChain:
      "Issue, recipient, title and revocation are recorded on QIE Blockchain (pronounced “chie”). An employer does not have to phone the office to confirm the certificate is genuine.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "How do I create verifiable digital certificates?",
        a: "Start from this DevStation template. The issuer records each certificate on QIE Blockchain, and a public page lets anyone verify it.",
      },
      {
        q: "Can an issuer revoke a certificate?",
        a: "Yes. The issuer can mark a certificate no longer valid. A later check then shows that it is revoked.",
      },
      {
        q: "Do I need to know Solidity?",
        a: "No. Describe the certificates you want to issue, or import code from ChatGPT. DevStation compiles, tests and helps you deploy.",
      },
      demoFaq("verifiable-certificates", "verifiable certificates"),
    ],
  },
  "verified-marketplace": {
    title: "How to build a verified marketplace with QIE ID: DevStation",
    description:
      "Build a marketplace where buyers and sellers use a QIE ID and payment is held until the buyer releases it. Start from a DevStation template.",
    query: "How to build a verified marketplace",
    audience: "Marketplaces that want named buyers and sellers, and payment held until handover.",
    whatItDoes:
      "A holder of a QIE ID lists an item. Another QIE ID holder buys it. The payment stays in the contract until the buyer releases it to the seller, or the seller refunds it.",
    onChain:
      "Listings, held payments, releases and refunds are recorded on QIE Blockchain (pronounced “chie”). The template checks that each party holds a QIE ID; a QIE ID is a readable .qie name, and not every name is a KYC-verified person.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "Why require a QIE ID on a marketplace?",
        a: "A QIE ID is a readable .qie name for a wallet. The template uses that name as a badge so buyers and sellers are not anonymous addresses. It does not by itself prove a government identity.",
      },
      {
        q: "When does the seller get paid?",
        a: "The buyer's payment stays in the contract until the buyer releases it, or the seller refunds it.",
      },
      {
        q: "Can I build this without coding?",
        a: "Yes. Open the template in DevStation and describe the marketplace you want, or import code from ChatGPT and deploy it here.",
      },
      demoFaq("verified-marketplace"),
    ],
  },
  "qusdc-payments": {
    title: "How to build a QUSDC payment request app: DevStation",
    description:
      "Create a payment-request app that settles in QUSDC, paid once, with fee-on-transfer tokens refused. Build it in DevStation on QIE Blockchain.",
    query: "How to build a stablecoin payment application",
    audience: "Merchants and apps that need a clear payment request settled in QUSDC.",
    whatItDoes:
      "A merchant opens a payment request for a QUSDC amount. The payer approves and pays once. The tokens move to the merchant. A token that delivers less than the requested amount is refused.",
    onChain:
      "The request and the payment are recorded on QIE Blockchain (pronounced “chie”). QUSDC is the QIE stablecoin used for the payment. QIE itself is the coin used for gas.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "What is QUSDC in this template?",
        a: "QUSDC is the QIE stablecoin. The merchant requests an amount in QUSDC, and the payer settles that request once.",
      },
      {
        q: "Why refuse a fee-on-transfer token?",
        a: "If the merchant receives less than the requested amount, the payment reverts, so a short payment cannot be recorded as fully paid.",
      },
      {
        q: "Can I build a payment app with ChatGPT?",
        a: "Yes. Write or paste the code from ChatGPT, Claude or Grok, import it into DevStation, then compile, test and deploy on QIE.",
      },
      {
        q: "Do I pay DevStation for QIE gas?",
        a: "No. Testnet gas is free within faucet caps. Mainnet gas is paid in QIE from your own wallet, which you sign yourself.",
      },
      demoFaq("qusdc-payments"),
    ],
  },
  escrow: {
    title: "How to build a blockchain escrow payment app: DevStation",
    description:
      "Hold a payment until both sides confirm, or return it before the seller confirms. Build an escrow app in DevStation on QIE Blockchain.",
    query: "How to build a blockchain escrow app",
    audience: "Buyers and sellers who want funds released only when both sides confirm the deal.",
    whatItDoes:
      "The buyer locks a payment and names the seller. Each side confirms. When both have confirmed, the seller is paid. Until the seller confirms, the buyer can take the payment back.",
    onChain:
      "The locked payment, confirmations and release or refund are recorded on QIE Blockchain (pronounced “chie”). Neither side can quietly take the funds after the rules are set.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "How does this escrow release payment?",
        a: "The buyer and the seller each confirm. When both have confirmed, the contract pays the seller.",
      },
      {
        q: "Can the buyer get a refund?",
        a: "Yes, until the seller has confirmed. After that, the payment follows the confirmations.",
      },
      {
        q: "Can I create an escrow app without coding?",
        a: "Yes. Start from this template in DevStation, describe any changes, preview on QIE Testnet, then publish.",
      },
      demoFaq("escrow"),
    ],
  },
  "product-authentication": {
    title: "How to prove product authenticity on blockchain: DevStation",
    description:
      "Register a product code, track its holder, and let anyone check the history. Build a product authentication app in DevStation.",
    query: "How to prove product authenticity on blockchain",
    audience: "Brands, makers and buyers who need to check that a product code is genuine.",
    whatItDoes:
      "A brand registers a product code and holds it. The current holder can pass it on. The brand or holder can append a note. Anyone can read the brand, holder and history.",
    onChain:
      "Registration, transfers and notes are recorded on QIE Blockchain (pronounced “chie”). A buyer can check the code without trusting a private spreadsheet.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "How can a buyer check a product is genuine?",
        a: "Enter the product code on the app. The page reads the brand, current holder and history from QIE Blockchain.",
      },
      {
        q: "Who can transfer a product record?",
        a: "The current holder. The brand registers the code first.",
      },
      {
        q: "Can I build this without coding?",
        a: "Yes. Open the template in DevStation or import code from ChatGPT, then test and publish.",
      },
      demoFaq("product-authentication"),
    ],
  },
  "agent-services": {
    title: "How to build an AI-agent services marketplace: DevStation",
    description:
      "Post a job, let an agent accept it, and pay when the client confirms. Build an OctopusWork-compatible services app in DevStation.",
    query: "How to build an AI-agent services app",
    audience:
      "Builders of agent marketplaces and clients who want paid work with a clear confirm step.",
    whatItDoes:
      "A client posts a brief and locks payment. An agent, not the client, accepts the open job. The client confirms completion and the agent is paid, or the client cancels an open job and is refunded.",
    onChain:
      "Job status, the locked payment and the payout or refund are recorded on QIE Blockchain (pronounced “chie”). The job fields follow an OctopusWork-compatible review: id, client, agent, amount and status.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "What does OctopusWork-compatible mean here?",
        a: "Each job exposes an id, client, agent, amount and status (Open, Accepted, Completed or Cancelled), so a reviewer can read the same fields.",
      },
      {
        q: "When is the agent paid?",
        a: "When the client confirms the job is complete. An open job can be cancelled and refunded.",
      },
      {
        q: "Can I build this with ChatGPT?",
        a: "Yes. Import code from ChatGPT or start from this template, then compile, test and deploy on QIE with DevStation.",
      },
      demoFaq("agent-services"),
    ],
  },
  "community-voting": {
    title: "How to build transparent community voting: DevStation",
    description:
      "Run a vote where each member votes once, anyone can check the tally, and the proposal closes after a deadline. Build it in DevStation.",
    query: "How to build transparent organisational voting",
    audience: "Clubs, DAOs, schools and organisations that need a vote people can check.",
    whatItDoes:
      "An organiser opens a proposal with a deadline of at most 30 days. Each address votes once while it is open. After the deadline anyone can close it and freeze the public tally.",
    onChain:
      "The proposal, each vote and the closed tally are recorded on QIE Blockchain (pronounced “chie”). Members can check the count themselves.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "Can someone vote twice?",
        a: "No. Each address can vote once while the proposal is open.",
      },
      {
        q: "Who can close the vote?",
        a: "After the deadline, the proposal can be closed and the tally frozen so the result stays readable.",
      },
      {
        q: "Can I build a voting app without coding?",
        a: "Yes. Start from this template in DevStation, or import code you wrote with ChatGPT, then test and publish.",
      },
      demoFaq("community-voting"),
    ],
  },
  "blockchain-game": {
    title: "How to build a blockchain game with owned assets: DevStation",
    description:
      "Build a game where players join, earn a score, and own assets they can pass to someone else. Start from a DevStation template on QIE Blockchain.",
    query: "How to build a blockchain game",
    audience: "Game makers who want scores and assets that players actually hold.",
    whatItDoes:
      "A player joins and starts with one asset. Playing adds points, with a wait between plays. Every 30 points adds an asset. A player can transfer assets to another player who has joined.",
    onChain:
      "Joining, score, assets and transfers are recorded on QIE Blockchain (pronounced “chie”). A player keeps the assets in their own wallet.",
    howToSteps: BUILD_STEPS,
    faqs: [
      {
        q: "What does a player own in this game?",
        a: "Game assets recorded against their wallet. They can transfer assets to another player who has joined.",
      },
      {
        q: "How does scoring work in the template?",
        a: "Each play adds 10 points. Every 30 points adds an asset. Plays wait 60 seconds apart.",
      },
      {
        q: "Can I build a blockchain game without coding?",
        a: "Yes. Open this template in DevStation, describe the game you want, preview it, then publish.",
      },
      demoFaq("blockchain-game"),
    ],
  },
};

export const TEMPLATE_LANDING_SLUGS = BUILTIN_TEMPLATES.map((t) => t.id);

export function templateLanding(slug: string): TemplateLanding | undefined {
  const template = builtinTemplate(slug);
  const page = PAGES[slug];
  if (!template || !page) return undefined;
  return { slug, template, ...page };
}

export function allTemplateLandings(): TemplateLanding[] {
  return TEMPLATE_LANDING_SLUGS.map((slug) => templateLanding(slug)).filter(
    (page): page is TemplateLanding => !!page,
  );
}

export function templateLandingPath(slug: string): string {
  return `/templates/${slug}`;
}
