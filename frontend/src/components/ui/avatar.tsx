import { cn, hash, initials } from "@/lib/utils";

const sizes = { xs: "size-6 text-[10px]", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-lg", xl: "size-20 text-2xl" };

/** Initials on a soft tint whose hue is derived from the person, so it never changes. */
export function Avatar({ name, seed, size = "sm", className }: { name: string; seed?: string; size?: keyof typeof sizes; className?: string }) {
  const h = hash(seed ?? name) % 360;
  return (
    <span
      aria-hidden
      style={{ "--h": h } as React.CSSProperties}
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-tight select-none",
        "bg-[oklch(0.9_0.05_var(--h))] text-[oklch(0.38_0.09_var(--h))] ring-1 ring-[oklch(0.82_0.05_var(--h))] ring-inset",
        "dark:bg-[oklch(0.3_0.05_var(--h))] dark:text-[oklch(0.88_0.07_var(--h))] dark:ring-[oklch(0.38_0.05_var(--h))]",
        sizes[size],
        size === "xl" && "font-serif font-normal text-3xl",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
