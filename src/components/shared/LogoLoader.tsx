import { cn } from "@/lib/utils";
import { LogoMark } from "./Logo";

// DevStation's loading state: the official mark, pulsing in place.
const SIZES = {
  sm: "h-7 w-7",
  md: "h-14 w-14",
  lg: "h-36 w-36",
} as const;

export function LogoAnimation({ size = "md" }: { size?: keyof typeof SIZES }) {
  return (
    <span className={cn("relative inline-flex shrink-0", SIZES[size])} aria-hidden>
      <LogoMark className="h-full w-full animate-pulse" />
    </span>
  );
}

/** A loading state: the animated mark, with an optional line under it. */
export function LogoLoader({
  label,
  size = "md",
  className,
}: {
  label?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label ?? "Loading"}
      className={cn("flex flex-col items-center justify-center gap-3", className)}
    >
      <LogoAnimation size={size} />
      {label && <span className="font-mono text-[11px] text-meta">{label}</span>}
    </div>
  );
}
