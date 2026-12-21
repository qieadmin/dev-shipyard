import { useRef, useState, type ReactNode, type RefObject } from "react";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Bot,
  Car,
  CheckCircle2,
  Compass,
  Fingerprint,
  Gamepad2,
  Gift,
  GraduationCap,
  Handshake,
  Info,
  Lock,
  Menu,
  PackageCheck,
  Plug,
  Rocket,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  UtensilsCrossed,
  Vote,
  Wallet,
  Wand2,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/shared/Logo";
import { CONNECT_AI_PARAGRAPHS, CONNECT_AI_PHASE, CONNECT_AI_TITLE } from "@/lib/connect-ai";
import { CODING_AGENT_URL, consoleHref, docsHref } from "@/lib/site-hosts";
import { HOME_FAQS } from "@/lib/seo/faqs";
import { BUILTIN_TEMPLATES } from "@/lib/templates/builtin-catalog";
import { Pricing } from "./Pricing";
import "./home.css";

// The public homepage. The hero is "Your idea. Your app. Any AI." The prompt
// and idea cards hand an idea to the agent at /agent?prompt=..., and each use
// case opens its full-stack template at /agent?template=...

const AGENT = CODING_AGENT_URL;

/** The agent, with an idea already typed into its prompt box. */
function agentWithPrompt(prompt: string): string {
  const text = prompt.trim();
  if (!text) return AGENT;
  return `${AGENT}${AGENT.includes("?") ? "&" : "?"}prompt=${encodeURIComponent(text)}`;
}

function agentQuery(query: string): string {
  return `${AGENT}${AGENT.includes("?") ? "&" : "?"}${query}`;
}

const USE_CASE_ICONS: Record<string, typeof Gift> = {
  "restaurant-loyalty": Gift,
  "event-tickets": Ticket,
  "verifiable-certificates": GraduationCap,
  "verified-marketplace": Fingerprint,
  "qusdc-payments": Wallet,
  escrow: Handshake,
  "product-authentication": PackageCheck,
  "agent-services": Bot,
  "community-voting": Vote,
  "blockchain-game": Gamepad2,
};

const LIVE_DEMOS: { name: string; href: string }[] = [
  { name: "Restaurant loyalty", href: "https://ocean-grill.devstation.qie.digital" },
  { name: "Verifiable certificates", href: "https://certificates.devstation.qie.digital" },
  { name: "Event tickets", href: "https://tickets.devstation.qie.digital" },
];

/** Addresses reserved for the next published demos. Not linked until they are live. */
const DEMO_SLOTS: { name: string; host: string }[] = [
  { name: "Verified marketplace", host: "marketplace.devstation.qie.digital" },
  { name: "Community voting", host: "vote.devstation.qie.digital" },
  { name: "Escrow", host: "escrow.devstation.qie.digital" },
];

type Idea = { label: string; prompt: string; icon: typeof Gift };

const HERO_IDEAS: Idea[] = [
  {
    label: "Loyalty rewards",
    icon: Gift,
    prompt:
      "I want to create a loyalty rewards application for my restaurant, where customers earn points every time they buy something.",
  },
  {
    label: "Digital certificates",
    icon: BadgeCheck,
    prompt:
      "I want to issue digital certificates for my training courses, so graduates can share them and employers can check they are genuine.",
  },
  {
    label: "Event ticketing",
    icon: Ticket,
    prompt:
      "I want an event ticketing application, where guests buy tickets and staff check them at the door to stop copies.",
  },
  {
    label: "Online marketplace",
    icon: Store,
    prompt:
      "I want an online marketplace where buyers and sellers are verified with QIE ID and payments are held in escrow until the buyer confirms.",
  },
  {
    label: "Voting application",
    icon: Vote,
    prompt:
      "I want a voting application for my organisation, where each member votes once and anyone can check the result.",
  },
  {
    label: "Escrow payments",
    icon: Handshake,
    prompt:
      "I want an escrow payment application that holds a payment safely and releases it only when both sides confirm the deal is done.",
  },
];

const WHY = [
  {
    icon: ShieldCheck,
    title: "Records anyone can check",
    body: "Important records are stored on QIE Blockchain, where nobody can quietly change or delete them. Anyone can look them up and confirm they are genuine.",
  },
  {
    icon: Wallet,
    title: "Customers truly own what they earn",
    body: "Points, tickets and certificates can belong to the customer's own QIE Wallet instead of only to your database. They keep them, and can use them in other apps that accept them.",
  },
  {
    icon: Scale,
    title: "Payments and escrow settle by code",
    body: "The agreed rules are written into the app. Money is released automatically when the conditions are met, without a middleman holding the funds.",
  },
  {
    icon: Fingerprint,
    title: "Verifiable identity with QIE ID",
    body: "People and businesses can prove who they are with QIE ID, so your users can check who they are dealing with and who they are paying.",
  },
  {
    icon: Vote,
    title: "Transparent votes",
    body: "Each vote is recorded so that everyone can check the count for themselves, instead of simply trusting the organiser's announcement.",
  },
];

const SCENARIOS = [
  {
    icon: UtensilsCrossed,
    title: "Restaurant loyalty",
    body: "A restaurant gives regulars points for every meal. The points sit in the customer's QIE Wallet, so the customer can see and keep them, and the restaurant can check each balance on QIE Blockchain.",
    prompt:
      "Build a loyalty app for my restaurant where customers earn points for every meal in their QIE Wallet and can redeem them for a free dish.",
  },
  {
    icon: GraduationCap,
    title: "School certificates",
    body: "A school issues course certificates to its graduates. A graduate shares a link, and an employer checks that the school really issued it, without phoning the office.",
    prompt:
      "Build an app for my school that issues digital course certificates graduates can share, with a page where employers can verify them.",
  },
  {
    icon: Ticket,
    title: "Event tickets",
    body: "An organiser sells tickets that buyers hold in their own wallet. At the door, staff check each ticket against the record, which helps spot copies and resale the organiser did not allow.",
    prompt:
      "Build an event ticketing app where buyers hold their tickets in their QIE Wallet and door staff scan them to check they are valid and unused.",
  },
  {
    icon: Car,
    title: "Second-hand vehicle marketplace",
    body: "A buyer and a seller, both verified with QIE ID, agree on a used car. The buyer's deposit is held in escrow and released only when both confirm the handover, or returned if the deal falls through.",
    prompt:
      "Build a marketplace for second-hand vehicles where buyers and sellers are verified with QIE ID and the buyer's deposit is held in escrow until both confirm the handover.",
  },
];

const STEPS = [
  {
    icon: Wand2,
    title: "Describe your idea",
    body: "Write what you want in ordinary words, or import a project you already started. The AI asks a few questions if anything is unclear.",
  },
  {
    icon: Sparkles,
    title: "AI builds and tests it",
    body: "DevStation writes the smart contracts and the app, then compiles and tests them and fixes errors it finds.",
  },
  {
    icon: Rocket,
    title: "Preview, then launch",
    body: "Try your app in a preview on QIE Testnet, then publish it at a shareable link when you are happy.",
  },
];

function Header() {
  const [open, setOpen] = useState(false);
  const links = [
    { label: "Why blockchain", href: "#why-blockchain" },
    { label: "Templates", href: "#use-cases" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
    { label: "Explore", href: "/explore" },
    { label: "My Apps", href: AGENT },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0720]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center px-4 sm:px-6 lg:px-8">
        <a href="/" aria-label="DevStation home" className="flex items-center gap-2.5">
          <LogoMark className="h-11 w-11" />
          <span className="text-[17px] font-semibold tracking-tight">DevStation</span>
        </a>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-8 text-[14px] md:flex">
          {links.map((l) => (
            <a key={l.label} href={l.href} className="h-muted transition hover:text-white">
              {l.label}
            </a>
          ))}
          <a href={AGENT} className="h-btn h-9 px-4 text-[14px]" style={{ height: 38 }}>
            Start building <ArrowRight className="h-4 w-4" />
          </a>
        </nav>
        <button
          type="button"
          className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 md:hidden"
          aria-expanded={open}
          aria-controls="h-mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <nav
          id="h-mobile-nav"
          aria-label="Main"
          className="border-t border-white/10 px-4 pb-4 pt-2 md:hidden"
        >
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-3 text-[15px] h-muted hover:bg-white/5 hover:text-white"
            >
              {l.label}
            </a>
          ))}
          <a href={AGENT} className="h-btn mt-2 h-11 w-full text-[15px]" style={{ height: 44 }}>
            Start building <ArrowRight className="h-4 w-4" />
          </a>
        </nav>
      )}
    </header>
  );
}

function DemoVideo() {
  const [missing, setMissing] = useState(false);
  return (
    <div className="mx-auto mt-8 max-w-[820px]">
      <p className="mb-3 text-center text-[13px] h-faint">A 60-second look at DevStation</p>
      {missing ? (
        <div className="h-video-fallback" role="img" aria-label="DevStation demo video">
          <p className="text-[16px] font-semibold">DevStation in 60 seconds</p>
          <p className="mt-2 text-[14px] leading-relaxed h-muted">
            The tour plays here when the video file is added at deploy.
          </p>
        </div>
      ) : (
        <video
          className="h-video"
          controls
          playsInline
          preload="metadata"
          poster="/video/devstation-demo-poster.svg"
          onError={() => setMissing(true)}
        >
          <source
            src="/video/devstation-demo.mp4"
            type="video/mp4"
            onError={() => setMissing(true)}
          />
        </video>
      )}
    </div>
  );
}

function Hero({
  value,
  setValue,
  boxRef,
}: {
  value: string;
  setValue: (v: string) => void;
  boxRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const [connectOpen, setConnectOpen] = useState(false);
  return (
    <section className="relative px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-24">
      <div className="mx-auto max-w-[920px] text-center">
        <p className="h-eyebrow">
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          Your AI blockchain app builder
        </p>
        <h1 className="mt-5 text-[38px] font-semibold leading-[1.06] tracking-[-0.03em] sm:text-[56px] lg:text-[68px]">
          Your idea. Your app. <span className="h-gradient-text">Any AI.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-[640px] text-[16px] leading-relaxed h-muted sm:text-[19px]">
          Build with our AI or bring your own code from ChatGPT, Claude, Grok or GitHub. Test,
          deploy and launch your blockchain application in minutes.
        </p>

        <form
          action={AGENT}
          method="get"
          className="h-prompt mx-auto mt-10 max-w-[820px] text-left"
          onSubmit={(e) => {
            e.preventDefault();
            window.location.href = agentWithPrompt(value);
          }}
        >
          <div className="h-prompt-inner p-4 sm:p-5">
            <label htmlFor="h-prompt" className="sr-only">
              What would you like to build today?
            </label>
            <textarea
              id="h-prompt"
              ref={boxRef}
              name="prompt"
              rows={3}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  window.location.href = agentWithPrompt(value);
                }
              }}
              placeholder="What would you like to build today?"
              className="h-textarea block w-full resize-none bg-transparent text-[16px] leading-relaxed outline-none sm:text-[17px]"
            />
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] h-faint">Testnet previews are free within usage limits.</p>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className="h-btn-ghost px-4 text-[15px]"
                  style={{ height: 46 }}
                  aria-expanded={connectOpen}
                  onClick={() => setConnectOpen((open) => !open)}
                >
                  <Plug className="h-4 w-4" aria-hidden /> {CONNECT_AI_TITLE}
                </button>
                <a
                  href={agentQuery("import=1")}
                  className="h-btn-ghost px-4 text-[15px]"
                  style={{ height: 46 }}
                >
                  Import project
                </a>
                <button type="submit" className="h-btn px-5 text-[15px]" style={{ height: 46 }}>
                  Build with AI <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </form>

        <DemoVideo />

        {connectOpen && (
          <div className="h-glass mx-auto mt-4 max-w-[820px] p-5 text-left sm:p-6">
            <p className="h-label">{CONNECT_AI_PHASE}</p>
            {CONNECT_AI_PARAGRAPHS.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[15px] leading-relaxed h-muted">
                {paragraph}
              </p>
            ))}
          </div>
        )}

        <div className="mx-auto mt-9 max-w-[820px] text-left">
          <p className="text-[14px] h-faint">Or start with an idea:</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {HERO_IDEAS.map((idea) => (
              <button
                key={idea.label}
                type="button"
                className="h-chip px-4 py-3.5 text-[15px]"
                aria-pressed={value === idea.prompt}
                onClick={() => {
                  setValue(idea.prompt);
                  boxRef.current?.focus({ preventScroll: true });
                }}
              >
                <idea.icon className="h-[18px] w-[18px] shrink-0 h-lilac" aria-hidden />
                {idea.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  children,
  id,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  id: string;
}) {
  return (
    <div className="mx-auto max-w-[760px] text-center">
      <p className="h-eyebrow">{eyebrow}</p>
      <h2
        id={id}
        className="mt-4 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] sm:text-[42px]"
      >
        {title}
      </h2>
      {children && (
        <div className="mt-4 text-[16px] leading-relaxed h-muted sm:text-[17px]">{children}</div>
      )}
    </div>
  );
}

function WhyBlockchain() {
  return (
    <section
      id="why-blockchain"
      aria-labelledby="why-title"
      className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <SectionHeading
          id="why-title"
          eyebrow="Why blockchain?"
          title={
            <>
              Why build on blockchain, <span className="h-gradient-text">not a normal app?</span>
            </>
          }
        >
          A normal app keeps its records in a database that only its owner can see or change. A
          blockchain app stores the records that matter on QIE Blockchain, where they can be checked
          by anyone and owned by the people they belong to. Here is what that means in practice.
        </SectionHeading>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="h-glass h-glass-hover p-6">
              <span className="h-icon h-11 w-11">
                <w.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-[18px] font-semibold">{w.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed h-muted">{w.body}</p>
            </div>
          ))}
          <div
            className="h-glass p-6"
            style={{ borderStyle: "dashed", borderColor: "rgba(229,140,200,0.35)" }}
          >
            <span className="h-icon h-11 w-11">
              <Info className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="mt-5 text-[18px] font-semibold">When a normal app is better</h3>
            <p className="mt-2 text-[15px] leading-relaxed h-muted">
              If your data must stay private, or nothing needs to be checked, owned or shared
              between apps, a normal app is often simpler and cheaper. Blockchain helps when trust,
              proof or ownership matters.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function LiveDemos() {
  return (
    <section
      id="live-demos"
      aria-labelledby="live-demos-title"
      className="h-section-line relative px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <SectionHeading id="live-demos-title" eyebrow="Live demos" title="Try a live demo">
          Open a real app and click around. No account required.
        </SectionHeading>
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LIVE_DEMOS.map((demo) => (
            <li key={demo.href}>
              <a
                href={demo.href}
                target="_blank"
                rel="noreferrer"
                className="h-glass h-glass-hover flex h-full flex-col p-5"
              >
                <span className="h-badge h-badge-ready">Live</span>
                <span className="mt-4 text-[18px] font-semibold">{demo.name}</span>
                <span className="mt-1 text-[14px] h-muted">
                  {demo.href.replace("https://", "")}
                </span>
              </a>
            </li>
          ))}
          {DEMO_SLOTS.map((slot) => (
            <li key={slot.host}>
              <div className="h-glass flex h-full flex-col p-5">
                <span className="h-badge">Ready when published</span>
                <span className="mt-4 text-[18px] font-semibold">{slot.name}</span>
                <span className="mt-1 text-[14px] h-muted">{slot.host}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function UseCases() {
  return (
    <section
      id="use-cases"
      aria-labelledby="use-cases-title"
      className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <SectionHeading id="use-cases-title" eyebrow="Use cases" title="What could you build?">
          Each of these is a tested template: a contract, its tests and a working page. Open one and
          change it in your own words.
        </SectionHeading>
        <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {BUILTIN_TEMPLATES.map((u) => {
            const Icon = USE_CASE_ICONS[u.id] ?? Sparkles;
            return (
              <li key={u.id}>
                <a
                  href={agentQuery(`template=${u.id}`)}
                  className="h-glass h-glass-hover flex w-full items-start gap-4 p-5 text-left sm:p-6"
                >
                  <span className="h-icon h-11 w-11 shrink-0">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[18px] font-semibold">{u.homepageLabel}</span>
                      <span className="h-badge h-badge-ready">Open template</span>
                    </span>
                    <span className="mt-1.5 block text-[15px] h-muted">{u.homepageBlurb}</span>
                  </span>
                  <ArrowRight className="mt-3 h-4 w-4 shrink-0 h-faint" aria-hidden />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Scenarios({ pick }: { pick: (prompt: string) => void }) {
  return (
    <section
      id="scenarios"
      aria-labelledby="scenarios-title"
      className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mx-auto max-w-[760px] text-center">
          <span className="h-label">Example scenarios</span>
          <h2
            id="scenarios-title"
            className="mt-4 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] sm:text-[42px]"
          >
            How blockchain apps help <span className="h-gradient-text">real businesses</span>
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed h-muted sm:text-[17px]">
            Illustrations of what you could build with DevStation. They are not customer stories or
            results.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          {SCENARIOS.map((s) => (
            <article key={s.title} className="h-glass flex flex-col p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="h-icon h-11 w-11">
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="h-label">Example scenario</span>
              </div>
              <h3 className="mt-5 text-[20px] font-semibold">{s.title}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed h-muted">{s.body}</p>
              <button
                type="button"
                onClick={() => pick(s.prompt)}
                className="mt-5 inline-flex items-center gap-2 self-start text-[14px] font-semibold h-lilac hover:text-white"
              >
                Try this idea <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1200px]">
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title="From idea to app in three steps"
        />
        <ol className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="h-glass p-6">
              <div className="flex items-center justify-between">
                <span className="h-icon h-11 w-11">
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="h-step-num text-[34px] font-semibold leading-none">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-[18px] font-semibold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed h-muted">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: Lock,
              text: "Your keys stay in your wallet. DevStation never asks for your seed phrase or private keys.",
            },
            {
              icon: CheckCircle2,
              text: "Tests and checks catch many mistakes, but compiling and passing tests does not guarantee an app is secure.",
            },
            {
              icon: Award,
              text: "QIE ID holders get extra launch credit to build 2 apps free, subject to usage limits.",
            },
          ].map((n) => (
            <div
              key={n.text}
              className="flex items-start gap-3 rounded-2xl border border-white/5 px-5 py-4"
            >
              <n.icon className="mt-0.5 h-5 w-5 shrink-0 h-lilac" aria-hidden />
              <p className="text-[14px] leading-relaxed h-muted">{n.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[800px]">
        <SectionHeading id="faq-title" eyebrow="FAQ" title="Frequently asked questions">
          Short answers about DevStation, QIE and QIE ID. The docs cover the console in more detail.
        </SectionHeading>
        <dl className="mt-12 space-y-6">
          {HOME_FAQS.map((item) => (
            <div key={item.q} className="h-glass p-6">
              <dt>
                <h3 className="text-[18px] font-semibold">{item.q}</h3>
              </dt>
              <dd className="mt-2 text-[15px] leading-relaxed h-muted">{item.a}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-center text-[14px] h-faint">
          More questions?{" "}
          <a href={docsHref("/docs/faq")} className="h-lilac hover:text-white">
            Read the docs FAQ
          </a>
          .
        </p>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="h-section-line relative px-4 py-20 sm:px-6 lg:px-8">
      <div className="h-glass relative mx-auto max-w-[1000px] overflow-hidden px-6 py-14 text-center sm:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-64 w-[70%] rounded-full opacity-60 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(213,38,138,0.45), rgba(120,65,194,0.35), transparent 70%)",
          }}
        />
        <h2 className="relative text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] sm:text-[42px]">
          Have an idea? <span className="h-gradient-text">Let's build it.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-[520px] text-[16px] h-muted">
          Describe it in your own words and see a working app on QIE Blockchain.
        </p>
        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          <a href="#top" className="h-btn px-6 text-[15px]" style={{ height: 48 }}>
            Describe your idea <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a href="/explore" className="h-btn-ghost px-6 text-[15px]" style={{ height: 48 }}>
            <Compass className="h-4 w-4" aria-hidden /> Explore apps
          </a>
        </div>
      </div>
    </section>
  );
}

const FOOTER: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: "Build",
    links: [
      ["DevStation agent", AGENT],
      ["My Apps", AGENT],
      ["Templates", `${AGENT}${AGENT.includes("?") ? "&" : "?"}tab=templates`],
      ["Console", consoleHref()],
      ["Pricing", "#pricing"],
    ],
  },
  {
    title: "Explore",
    links: [
      ["Showcase", "/showcase"],
      ["Explorer", consoleHref("/explorer/mainnet")],
      ["Marketplace", consoleHref("/launchkit/marketplace")],
    ],
  },
  {
    title: "Learn",
    links: [
      ["Docs", docsHref()],
      ["Quickstart", docsHref("/docs/quickstart")],
      ["About QIE Blockchain", "https://qie.digital"],
    ],
  },
];

function Footer() {
  return (
    <footer className="h-section-line relative px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-8 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-11 w-11" />
            <span className="text-[17px] font-semibold">DevStation</span>
          </div>
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed h-muted">
            Your idea. Your app. Any AI. Build with DevStation, or bring code from ChatGPT, Claude,
            Grok or GitHub, then test, deploy and launch on QIE Blockchain.
          </p>
        </div>
        {FOOTER.map((col) => (
          <div key={col.title}>
            <div className="text-[12px] font-semibold uppercase tracking-[0.14em] h-faint">
              {col.title}
            </div>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="h-muted transition hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-10 max-w-[1200px] text-[13px] h-faint">
        © {new Date().getFullYear()} DevStation Labs. Built on QIE Blockchain.
      </p>
    </footer>
  );
}

export function RedesignHome() {
  const [value, setValue] = useState("");
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const pick = (prompt: string) => {
    setValue(prompt);
    document.getElementById("top")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
    window.setTimeout(() => boxRef.current?.focus({ preventScroll: true }), 450);
  };
  return (
    <div id="top" className="ds-home relative min-h-screen overflow-x-clip">
      <div className="h-bg" aria-hidden>
        <div className="h-grid" />
        <div className="h-orb h-orb-a" />
        <div className="h-orb h-orb-b" />
        <div className="h-orb h-orb-c" />
      </div>
      <div className="relative z-10">
        <Header />
        <main>
          <Hero value={value} setValue={setValue} boxRef={boxRef} />
          <LiveDemos />
          <WhyBlockchain />
          <UseCases />
          <Scenarios pick={pick} />
          <HowItWorks />
          <Pricing />
          <Faq />
          <ClosingCta />
        </main>
        <Footer />
      </div>
    </div>
  );
}
