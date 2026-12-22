import { ArrowRight, Trophy } from "lucide-react";
import {
  HACKATHON_4_CTA,
  HACKATHON_4_HEADLINE,
  HACKATHON_4_KYC,
  HACKATHON_4_PRIZE,
  HACKATHON_4_URL,
  HACKATHON_4_WINDOW,
} from "@/lib/hackathon-4";

export function HackathonBanner({ compact = false }: { compact?: boolean }) {
  return (
    <section
      id="hackathon-4"
      aria-labelledby="hackathon-4-title"
      className={
        compact
          ? "relative px-4 py-8 sm:px-6 lg:px-8"
          : "h-section-line relative px-4 py-12 sm:px-6 lg:px-8"
      }
    >
      <div className="h-glass mx-auto flex max-w-[1200px] flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="min-w-0">
          <p className="h-eyebrow">
            <Trophy className="h-3.5 w-3.5" aria-hidden />
            QIE Hackathon 4.0
          </p>
          <h2
            id="hackathon-4-title"
            className="mt-3 text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[30px]"
          >
            {HACKATHON_4_HEADLINE}
          </h2>
          <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed h-muted">
            {HACKATHON_4_PRIZE} · {HACKATHON_4_WINDOW}. {HACKATHON_4_KYC}
          </p>
        </div>
        <a
          href={HACKATHON_4_URL}
          target="_blank"
          rel="noreferrer"
          className="h-btn shrink-0 px-5 text-[15px]"
          style={{ height: 46 }}
        >
          {HACKATHON_4_CTA} <ArrowRight className="h-4 w-4" aria-hidden />
        </a>
      </div>
    </section>
  );
}
