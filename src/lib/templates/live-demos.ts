// Live demonstration apps published from DevStation templates. Only list a
// URL after it has been checked. Reserved hosts stay unpublished until the
// demo is actually live.

export type LiveDemo = {
  templateId: string;
  name: string;
  href: string;
};

export type DemoSlot = {
  templateId: string;
  name: string;
  host: string;
};

export const LIVE_DEMOS: readonly LiveDemo[] = [
  {
    templateId: "restaurant-loyalty",
    name: "Restaurant loyalty",
    href: "https://ocean-grill.devstation.qie.digital",
  },
  {
    templateId: "verifiable-certificates",
    name: "Verifiable certificates",
    href: "https://certificates.devstation.qie.digital",
  },
  {
    templateId: "event-tickets",
    name: "Event tickets",
    href: "https://tickets.devstation.qie.digital",
  },
  {
    templateId: "verified-marketplace",
    name: "Verified marketplace",
    href: "https://verified-marketplace.devstation.qie.digital",
  },
  {
    templateId: "community-voting",
    name: "Community voting",
    href: "https://vote.devstation.qie.digital",
  },
  {
    templateId: "escrow",
    name: "Escrow",
    href: "https://escrow.devstation.qie.digital",
  },
];

/** Addresses reserved for the next published demos. Not linked until they are live. */
export const DEMO_SLOTS: readonly DemoSlot[] = [];

export function liveDemoFor(templateId: string): LiveDemo | undefined {
  return LIVE_DEMOS.find((d) => d.templateId === templateId);
}

export function demoSlotFor(templateId: string): DemoSlot | undefined {
  return DEMO_SLOTS.find((d) => d.templateId === templateId);
}
