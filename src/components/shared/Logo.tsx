import { siteHref } from "@/lib/site-hosts";
import { cn } from "@/lib/utils";

// Official DevStation mark: cube, orbit and circuit emblem on a transparent
// background, so it sits cleanly on both dark and light surfaces.
// `tone` is kept so existing call sites stay valid; the artwork is full colour
// in every context.
export function LogoMark({ className }: { className?: string; tone?: "brand" | "bare" | "ink" }) {
  return (
    <img
      src="/devstation-mark.png"
      alt="DevStation"
      width={128}
      height={128}
      className={cn("h-8 w-8 object-contain", className)}
    />
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  // Clickable brand: navigates back to the landing page.
  return (
    <a href={siteHref("/")} className="flex items-center gap-2" aria-label="DevStation home">
      <LogoMark />
      {!compact && (
        <div>
          <div className="font-mono text-sm font-bold tracking-tight text-foreground">
            Dev<span className="text-primary">Station</span>
          </div>
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-meta">
            AI Developer OS
          </div>
        </div>
      )}
    </a>
  );
}
