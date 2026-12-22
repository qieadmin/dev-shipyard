import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/shared/Logo";
import { HACKATHON_4_CTA, HACKATHON_4_URL } from "@/lib/hackathon-4";
import { CODING_AGENT_URL } from "@/lib/site-hosts";
import { allTemplateLandings, type TemplateLanding } from "@/lib/templates/landing-pages";
import { demoSlotFor, liveDemoFor } from "@/lib/templates/live-demos";
import { HackathonBanner } from "./HackathonBanner";
import "./home.css";

function agentTemplateHref(id: string): string {
  return `${CODING_AGENT_URL}${CODING_AGENT_URL.includes("?") ? "&" : "?"}template=${encodeURIComponent(id)}`;
}

function DemoStatus({ slug }: { slug: string }) {
  const live = liveDemoFor(slug);
  if (live) {
    return (
      <p className="text-[15px] leading-relaxed h-muted">
        Live demo:{" "}
        <a href={live.href} target="_blank" rel="noreferrer" className="h-lilac hover:text-white">
          {live.href.replace("https://", "")}
        </a>
        . No account required.
      </p>
    );
  }
  const slot = demoSlotFor(slug);
  if (slot) {
    return (
      <p className="text-[15px] leading-relaxed h-muted">
        A public demo is not live yet. {slot.host} is reserved and will be linked here when it is
        published.
      </p>
    );
  }
  return (
    <p className="text-[15px] leading-relaxed h-muted">
      A public demo for this template is not published yet. Build it in DevStation and preview it on
      QIE Testnet.
    </p>
  );
}

function LandingChrome({ children }: { children: ReactNode }) {
  return (
    <div className="ds-home relative min-h-screen overflow-x-clip">
      <div className="h-bg" aria-hidden>
        <div className="h-grid" />
        <div className="h-orb h-orb-a" />
        <div className="h-orb h-orb-b" />
        <div className="h-orb h-orb-c" />
      </div>
      <div className="relative z-10">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0720]/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center px-4 sm:px-6 lg:px-8">
            <a href="/" aria-label="DevStation home" className="flex items-center gap-2.5">
              <LogoMark className="h-11 w-11" />
              <span className="text-[17px] font-semibold tracking-tight">DevStation</span>
            </a>
            <nav className="ml-auto flex items-center gap-5 text-[14px]">
              <a href="/templates" className="h-muted transition hover:text-white">
                Templates
              </a>
              <a href="/#pricing" className="h-muted transition hover:text-white">
                Pricing
              </a>
              <a
                href={CODING_AGENT_URL}
                className="h-btn h-9 px-4 text-[14px]"
                style={{ height: 38 }}
              >
                Start building <ArrowRight className="h-4 w-4" />
              </a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="h-section-line relative px-4 py-10 sm:px-6 lg:px-8">
          <p className="mx-auto max-w-[1200px] text-[13px] h-faint">
            © {new Date().getFullYear()} DevStation Labs. Built on QIE Blockchain.{" "}
            <a
              href="https://qie.digital"
              target="_blank"
              rel="noreferrer"
              className="h-lilac hover:text-white"
            >
              About QIE Blockchain
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}

export function TemplateIndexPage() {
  const pages = allTemplateLandings();
  return (
    <LandingChrome>
      <main className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1200px]">
          <p className="h-eyebrow">Templates</p>
          <h1 className="mt-4 text-[34px] font-semibold tracking-[-0.03em] sm:text-[48px]">
            Build a blockchain app from a tested template
          </h1>
          <p className="mt-4 max-w-[680px] text-[16px] leading-relaxed h-muted">
            Each guide explains what the app does, who it is for, and what is recorded on QIE
            Blockchain (pronounced “chie”). Open a guide, then build the app in DevStation.
          </p>
          <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {pages.map((page) => (
              <li key={page.slug}>
                <a
                  href={`/templates/${page.slug}`}
                  className="h-glass h-glass-hover flex h-full flex-col p-6"
                >
                  <span className="text-[18px] font-semibold">{page.template.homepageLabel}</span>
                  <span className="mt-2 text-[15px] h-muted">{page.template.homepageBlurb}</span>
                  <span className="mt-4 text-[14px] font-semibold h-lilac">{page.query}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <HackathonBanner compact />
    </LandingChrome>
  );
}

export function TemplateLandingPage({ page }: { page: TemplateLanding }) {
  return (
    <LandingChrome>
      <main className="px-4 py-14 sm:px-6 lg:px-8">
        <article className="mx-auto max-w-[800px]">
          <p className="h-eyebrow">{page.query}</p>
          <h1 className="mt-4 text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[46px]">
            {page.template.name}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed h-muted">{page.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={agentTemplateHref(page.slug)}
              className="h-btn px-5 text-[15px]"
              style={{ height: 46 }}
            >
              Build this app <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <a
              href={HACKATHON_4_URL}
              target="_blank"
              rel="noreferrer"
              className="h-btn-ghost px-5 text-[15px]"
              style={{ height: 46 }}
            >
              {HACKATHON_4_CTA}
            </a>
          </div>

          <section className="mt-12">
            <h2 className="text-[22px] font-semibold">What this app does</h2>
            <p className="mt-3 text-[16px] leading-relaxed h-muted">{page.whatItDoes}</p>
          </section>
          <section className="mt-8">
            <h2 className="text-[22px] font-semibold">Who it is for</h2>
            <p className="mt-3 text-[16px] leading-relaxed h-muted">{page.audience}</p>
          </section>
          <section className="mt-8">
            <h2 className="text-[22px] font-semibold">What goes on-chain</h2>
            <p className="mt-3 text-[16px] leading-relaxed h-muted">{page.onChain}</p>
          </section>
          <section className="mt-8">
            <h2 className="text-[22px] font-semibold">Live demonstration</h2>
            <div className="mt-3">
              <DemoStatus slug={page.slug} />
            </div>
          </section>
          <section className="mt-8">
            <h2 className="text-[22px] font-semibold">How to build it</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-[16px] leading-relaxed h-muted">
              {page.howToSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
          <section className="mt-10">
            <h2 className="text-[22px] font-semibold">Questions</h2>
            <dl className="mt-5 space-y-4">
              {page.faqs.map((item) => (
                <div key={item.q} className="h-glass p-5">
                  <dt>
                    <h3 className="text-[17px] font-semibold">{item.q}</h3>
                  </dt>
                  <dd className="mt-2 text-[15px] leading-relaxed h-muted">{item.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </article>
      </main>
      <HackathonBanner compact />
    </LandingChrome>
  );
}
