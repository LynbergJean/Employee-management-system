import { Crown, CircleCheck, CircleMinus, CirclePause, CircleX, ShieldCheck, User } from "lucide-react";
import { statusTone } from "@/lib/people";
import { cn } from "@/lib/utils";

const tones = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-neutral-soft text-ink-2",
  accent: "bg-accent-soft text-accent",
} as const;

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium whitespace-nowrap [&_svg]:size-3.5", tones[tone], className)}>
      {children}
    </span>
  );
}

const statusIcon = { good: CircleCheck, warn: CirclePause, bad: CircleX, neutral: CircleMinus };

/** Status always carries an icon + label, never color alone. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = statusTone(status);
  const Icon = statusIcon[tone];
  return (
    <Badge tone={tone} className={className}>
      <Icon aria-hidden />
      {status}
    </Badge>
  );
}

/** Owner made the workspace. Admin can manage logins. Everyone else is a member. */
export function accessLevel(user: { is_owner: boolean; permissions: string[] }) {
  if (user.is_owner) return "Owner";
  if (user.permissions.includes("users:manage")) return "Admin";
  return "Member";
}

export function RoleBadge({ user }: { user: { is_owner: boolean; permissions: string[] } }) {
  const level = accessLevel(user);
  const Icon = level === "Owner" ? Crown : level === "Admin" ? ShieldCheck : User;
  return (
    <Badge tone={level === "Member" ? "neutral" : "accent"}>
      <Icon aria-hidden />
      {level}
    </Badge>
  );
}
