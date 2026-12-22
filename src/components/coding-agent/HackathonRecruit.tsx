import { ArrowRight, Trophy } from "lucide-react";
import {
  HACKATHON_4_CTA,
  HACKATHON_4_HEADLINE,
  HACKATHON_4_KYC,
  HACKATHON_4_PRIZE,
  HACKATHON_4_URL,
  HACKATHON_4_WINDOW,
} from "@/lib/hackathon-4";

/** Compact Hackathon 4.0 recruitment on agent templates and publish views. */
export function HackathonRecruit() {
  return (
    <aside className="rounded-2xl border border-border bg-surface p-5">
      <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">
        <Trophy className="h-3.5 w-3.5" aria-hidden />
        QIE Hackathon 4.0
      </p>
      <p className="mt-2 text-[16px] font-semibold text-foreground">{HACKATHON_4_HEADLINE}</p>
      <p className="mt-2 text-[13.5px] leading-6 text-muted-foreground">
        {HACKATHON_4_PRIZE} · {HACKATHON_4_WINDOW}. {HACKATHON_4_KYC}
      </p>
      <a
        href={HACKATHON_4_URL}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex items-center gap-2 text-[13.5px] font-medium text-primary hover:underline"
      >
        {HACKATHON_4_CTA} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
      </a>
    </aside>
  );
}
