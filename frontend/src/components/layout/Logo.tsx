import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-ink" />
      <path d="M21 8H10v16h11M10 16h7" fill="none" className="stroke-bg" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="21.5" cy="16" r="2.5" className="fill-accent" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col">
        <span className="display text-[26px] leading-none text-ink">EMS</span>
        <span className="mt-0.5 text-[10px] leading-none font-medium tracking-[0.08em] text-ink-3 uppercase">Employee Management</span>
      </span>
    </span>
  );
}
