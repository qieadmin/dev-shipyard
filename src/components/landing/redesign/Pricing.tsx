import { useEffect, useState } from "react";
import { ArrowRight, Check, Code2, Coins, Crown, Gift, Sparkles } from "lucide-react";
import { qieBonusCreditUsd } from "@/lib/billing/qie-bonus";
import { QIE_ID_SITE } from "@/lib/billing/launch-credit";
import { CODING_AGENT_URL } from "@/lib/site-hosts";

const AGENT = CODING_AGENT_URL;

type PublicPricing = {
  providers: string[];
  proPriceUsd: number;
  proIncludedUsd: number;
  proFreeDailyUsd: number | null;
  qieBonusPercent: number;
  minTopUpUsd: number;
  topUps: number[];
  launchCreditUsd: number;
  qieIdLaunchCreditUsd: number;
};

const FALLBACK: PublicPricing = {
  providers: [],
  proPriceUsd: 19,
  proIncludedUsd: 14,
  proFreeDailyUsd: 0.5,
  qieBonusPercent: 20,
  minTopUpUsd: 5,
  topUps: [5, 10, 25, 50, 100],
  launchCreditUsd: 5,
  qieIdLaunchCreditUsd: 8,
};

function money(n: number): string {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

function agentQuery(query: string): string {
  return `${AGENT}${AGENT.includes("?") ? "&" : "?"}${query}`;
}

export function Pricing() {
  const [billing, setBilling] = useState<PublicPricing>(FALLBACK);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/agent/billing", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: Partial<PublicPricing> | null) => {
        if (cancelled || !body) return;
        setBilling({
          providers: Array.isArray(body.providers) ? body.providers : [],
          proPriceUsd: Number(body.proPriceUsd) || FALLBACK.proPriceUsd,
          proIncludedUsd: Number(body.proIncludedUsd) || FALLBACK.proIncludedUsd,
          proFreeDailyUsd:
            body.proFreeDailyUsd === null
              ? null
              : Number(body.proFreeDailyUsd ?? FALLBACK.proFreeDailyUsd),
          qieBonusPercent:
            body.qieBonusPercent === undefined
              ? FALLBACK.qieBonusPercent
              : Number(body.qieBonusPercent),
          minTopUpUsd: Number(body.minTopUpUsd) || FALLBACK.minTopUpUsd,
          topUps: Array.isArray(body.topUps) && body.topUps.length ? body.topUps : FALLBACK.topUps,
          launchCreditUsd: Number(body.launchCreditUsd) || FALLBACK.launchCreditUsd,
          qieIdLaunchCreditUsd: Number(body.qieIdLaunchCreditUsd) || FALLBACK.qieIdLaunchCreditUsd,
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const canPay = billing.providers.length > 0;
  const bonus = billing.qieBonusPercent;
  const tenGets = qieBonusCreditUsd(10, bonus);
  const fiftyGets = qieBonusCreditUsd(50, bonus);
  const amounts = billing.topUps.map((n) => money(n)).join(", ");
  const proDaily =
    billing.proFreeDailyUsd === null
      ? "unlimited free-model use"
      : `${money(billing.proFreeDailyUsd)}/day free-model allowance`;

  const cards = [
    {
      key: "byo",
      icon: Code2,
      name: "Bring Your Own Code",
      price: "$0",
      per: "forever",
      highlight: false,
      points: [
        "Paste or import code from ChatGPT, Claude, Grok, or GitHub",
        "Compile, test on QIE Testnet, and deploy to QIE Mainnet",
        "You pay only standard QIE network gas",
      ],
      cta: { href: agentQuery("import=1"), label: "Import project" },
    },
    {
      key: "starter",
      icon: Gift,
      name: "Free Starter",
      price: "$0",
      per: "capped trial",
      highlight: false,
      points: [
        `${money(billing.launchCreditUsd)} starter AI build credit`,
        `${money(billing.qieIdLaunchCreditUsd)} when you link a .qie name (QIE ID)`,
        "Try full-stack AI app generation, subject to per-build and daily free-trial caps",
      ],
      cta: { href: AGENT, label: "Start building" },
    },
    {
      key: "payg",
      icon: Coins,
      name: "Pay-As-You-Go Credits",
      price: `from ${money(billing.minTopUpUsd)}`,
      per: "",
      highlight: false,
      points: [
        `Top up anytime (${amounts}) via card/QUSDC`,
        `Pay in QIE coins for +${bonus}% bonus credits (e.g. $10 in QIE gives ${money(tenGets)} of build credits; $50 in QIE gives ${money(fiftyGets)})`,
        "Credits never expire",
      ],
      cta: canPay
        ? { href: "/agent/credits", label: "Add credit" }
        : { href: AGENT, label: "Start building" },
    },
    {
      key: "pro",
      icon: Crown,
      name: "Pro",
      price: money(billing.proPriceUsd),
      per: "/month",
      highlight: true,
      points: [
        `${money(billing.proIncludedUsd)} included monthly AI build credit`,
        proDaily,
        "Priority builds and GitHub sync",
        `Pay in QIE coins for +${bonus}% bonus credits on top-ups`,
      ],
      cta: canPay
        ? { href: "/agent/credits", label: "Get Pro" }
        : { href: "/agent/credits", label: "See credits" },
    },
  ];

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mx-auto max-w-[760px] text-center">
          <p className="h-eyebrow">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Pricing
          </p>
          <h2
            id="pricing-title"
            className="mt-4 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] sm:text-[42px]"
          >
            Clear prices. <span className="h-gradient-text">Free to start.</span>
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed h-muted sm:text-[17px]">
            Bring your own code at no charge, try AI builds with starter credit, then top up or
            subscribe when you need more. Pay in QIE coins for +{bonus}% bonus credits.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <li key={card.key}>
              <article
                className={`h-glass flex h-full flex-col p-6 ${
                  card.highlight ? "border-[rgba(185,166,238,0.45)]" : ""
                }`}
              >
                <span className="h-icon h-11 w-11">
                  <card.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-5 text-[18px] font-semibold">{card.name}</h3>
                <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight">
                  {card.price}
                  {card.per && (
                    <span className="ml-1.5 text-[13px] font-normal h-faint">{card.per}</span>
                  )}
                </p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {card.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2 text-[14px] leading-relaxed h-muted"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 h-lilac" aria-hidden />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href={card.cta.href}
                  className={`mt-6 inline-flex h-11 items-center justify-center gap-2 px-4 text-[14px] ${
                    card.highlight ? "h-btn" : "h-btn-ghost"
                  }`}
                >
                  {card.cta.label} <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </article>
            </li>
          ))}
        </ul>

        <div className="h-glass mx-auto mt-6 max-w-[920px] p-5 text-center sm:p-6">
          <p className="text-[14px] leading-relaxed h-muted">
            {ready && !canPay
              ? "Self-serve card and QIE coin checkout is launching soon. You can still import code, claim starter credit, and build today."
              : canPay
                ? "Card and QUSDC checkout is available from Credits. Paying in QIE coins for the +" +
                  bonus +
                  "% bonus is launching soon."
                : "Checking whether checkout is open…"}
          </p>
          <p className="mt-3 text-[14px] leading-relaxed h-muted">
            Need a name for the extra starter credit?{" "}
            <a
              href={QIE_ID_SITE}
              target="_blank"
              rel="noreferrer"
              className="h-lilac hover:text-white"
            >
              Get a .qie name
            </a>
            . Learn more in{" "}
            <a
              href="https://qie.digital"
              target="_blank"
              rel="noreferrer"
              className="h-lilac hover:text-white"
            >
              About QIE Blockchain
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
