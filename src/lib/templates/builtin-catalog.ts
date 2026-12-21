// The ten full-stack QIE apps shipped with DevStation. The homepage use-case
// cards and the agent's Templates tab both read this list, so a card and the
// project it opens cannot drift apart.
//
// Order matches the homepage cards. Do not reorder it without the page.

export interface BuiltinTemplate {
  id: string;
  name: string;
  blurb: string;
  homepageLabel: string;
  homepageBlurb: string;
}

export const BUILTIN_TEMPLATES: readonly BuiltinTemplate[] = [
  {
    id: "restaurant-loyalty",
    name: "Restaurant Loyalty",
    blurb: "Points for every meal, issued by the restaurant and redeemed by the customer.",
    homepageLabel: "Loyalty programmes",
    homepageBlurb: "Restaurants, retailers and hotels.",
  },
  {
    id: "event-tickets",
    name: "Event Tickets",
    blurb: "A gathering the organiser names, tickets a guest holds, and a one-time door check.",
    homepageLabel: "Event ticketing",
    homepageBlurb: "Digital tickets with ownership verification.",
  },
  {
    id: "verifiable-certificates",
    name: "Verifiable Certificates",
    blurb: "Issue a certificate, share it, and let anyone check it is still valid.",
    homepageLabel: "Digital certificates",
    homepageBlurb: "Schools, universities and training providers.",
  },
  {
    id: "verified-marketplace",
    name: "Verified Marketplace",
    blurb: "Listings and purchases that require a QIE ID, with payment held until release.",
    homepageLabel: "Verified marketplaces",
    homepageBlurb: "Buyers and sellers verified through QIE ID.",
  },
  {
    id: "qusdc-payments",
    name: "QUSDC Payments",
    blurb: "A payment request settled in QUSDC, paid once, with fee-on-transfer tokens refused.",
    homepageLabel: "Payment applications",
    homepageBlurb: "Stablecoin payments and payment requests.",
  },
  {
    id: "escrow",
    name: "Escrow",
    blurb: "A payment held until both sides confirm, or returned before the seller confirms.",
    homepageLabel: "Escrow services",
    homepageBlurb: "Payments released against agreed conditions.",
  },
  {
    id: "product-authentication",
    name: "Product Authentication",
    blurb: "A product code, its current holder, and a history anyone can check.",
    homepageLabel: "Product authentication",
    homepageBlurb: "Proof of authenticity and product history.",
  },
  {
    id: "agent-services",
    name: "AI-Agent Services",
    blurb:
      "OctopusWork-compatible jobs: a client posts work, an agent accepts, the client confirms.",
    homepageLabel: "AI-agent services",
    homepageBlurb: "Applications integrated with OctopusWork.",
  },
  {
    id: "community-voting",
    name: "Community Voting",
    blurb: "One vote per member, a public tally, and a close when the deadline has passed.",
    homepageLabel: "Voting systems",
    homepageBlurb: "Transparent organisational voting.",
  },
  {
    id: "blockchain-game",
    name: "Blockchain Game",
    blurb: "A joined player, a score, and game assets they can pass to someone else.",
    homepageLabel: "Blockchain games",
    homepageBlurb: "Digital rewards and game assets.",
  },
];

const BY_ID = new Map(BUILTIN_TEMPLATES.map((t) => [t.id, t]));

export function builtinTemplate(id: string): BuiltinTemplate | undefined {
  return BY_ID.get(id);
}

export function isBuiltinTemplateId(id: string): boolean {
  return BY_ID.has(id);
}
