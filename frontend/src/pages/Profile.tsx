import { useState } from "react";
import { Copy, KeyRound, LogIn, Monitor, Moon, ShieldCheck, Sun, UserPlus, Activity, UserMinus, SlidersHorizontal, Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useTheme, type ThemePreference } from "@/context/ThemeContext";
import { useNow } from "@/hooks/useNow";
import { parseApiError } from "@/lib/api";
import { countdown, formatDateTime, timeAgo } from "@/lib/format";
import { useMe } from "@/lib/queries";
import { titleCase } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/types";
import { PageHeader } from "@/components/layout/AppShell";
import { useAppActions } from "@/components/layout/AppActions";
import { Avatar } from "@/components/ui/avatar";
import { RoleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/card";
import { Kbd, modKey } from "@/components/ui/kbd";
import { Segmented } from "@/components/ui/segmented";
import { copy } from "@/components/employees/EmployeeDrawer";

const ACTION_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  register: UserPlus,
  login: LogIn,
  account_created: UserPlus,
  user_created: UserPlus,
  user_removed: UserMinus,
  permissions_changed: SlidersHorizontal,
};

export function Profile() {
  const { email, claims, logout, can } = useAuth();
  const { data: me, isLoading, isError, error } = useMe();
  const { preference, setPreference } = useTheme();
  const { openShortcuts } = useAppActions();
  const navigate = useNavigate();
  const now = useNow(1000);
  const [showAll, setShowAll] = useState(false);

  const msLeft = claims?.exp ? claims.exp * 1000 - now : 0;
  const lifetime = claims?.exp && claims.iat ? (claims.exp - claims.iat) * 1000 : 30 * 60_000;
  const logs = [...(me?.activity_logs ?? [])].reverse();
  const visibleLogs = showAll ? logs : logs.slice(0, 8);
  const displayName = me?.name ? titleCase(me.name) : email ?? "";

  return (
    <>
      <PageHeader eyebrow="Account" title="Profile" subtitle="Who you're signed in as, your session, and what you've done." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden p-6 lg:col-span-2">
          <div className="pointer-events-none absolute -top-32 -right-20 size-80 rounded-full bg-accent/10 blur-3xl" aria-hidden />
          {isLoading ? (
            <div className="flex items-center gap-5">
              <Skeleton className="size-20 rounded-full" />
              <div className="space-y-3">
                <Skeleton className="h-8 w-56" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          ) : isError ? (
            <p className="text-sm text-bad">{parseApiError(error).message}</p>
          ) : (
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar name={displayName} seed={email ?? undefined} size="xl" />
              <div className="min-w-0">
                <h2 className="display text-[40px] text-ink">{displayName || "Unnamed"}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button onClick={() => email && copy(email, "Email")} className="group flex items-center gap-1.5 font-mono text-sm text-ink-2 hover:text-ink">
                    {email}
                    <Copy className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                  {me && <RoleBadge user={me} />}
                </div>
                {me?.workspace && (
                  <p className="mt-3 text-sm text-ink-2">
                    {me.is_owner ? "You own" : "You're in"} <span className="font-medium text-ink">{me.workspace.name}</span>
                  </p>
                )}
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Your permissions">
                  {PERMISSIONS.map(({ key, label }) => {
                    const on = can(key);
                    return (
                      <li
                        key={key}
                        className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs ${on ? "border-line bg-surface text-ink" : "border-dashed border-line text-ink-3 line-through decoration-ink-3/50"}`}
                      >
                        {on ? <Check className="size-3 text-good" aria-hidden /> : <X className="size-3" aria-hidden />}
                        {label}
                        <span className="sr-only">{on ? "(allowed)" : "(not allowed)"}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-[13px] font-medium text-ink-3">
            <KeyRound className="size-4" /> Session
          </div>
          <p className="mt-3 font-mono text-[40px] leading-none font-medium tracking-tight text-ink tabular-nums">{countdown(msLeft)}</p>
          <p className="mt-2 text-[13px] text-ink-2">left before you're signed out</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div
              className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${msLeft < 120_000 ? "bg-warn" : "bg-ink"}`}
              style={{ width: `${Math.max(0, Math.min(100, (msLeft / lifetime) * 100))}%` }}
            />
          </div>
          {claims?.iat && <p className="mt-3 text-xs text-ink-3">Signed in {timeAgo(new Date(claims.iat * 1000))}</p>}
          <Button
            variant="secondary"
            size="sm"
            className="mt-4 w-full"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Sign out
          </Button>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Activity" subtitle="What the server has logged for your account, newest first" />
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : logs.length === 0 ? (
            <EmptyState icon={<Activity />} title="Nothing logged yet" body="Account events will appear here." />
          ) : (
            <>
              <ol className="relative mx-5 mt-5 mb-2 space-y-5 border-l border-line pl-7">
                {visibleLogs.map((log, i) => {
                  const Icon = ACTION_ICON[log.action] ?? ShieldCheck;
                  return (
                    <li key={i} className="relative">
                      <span className="absolute top-0 -left-[41px] grid size-7 place-items-center rounded-full border border-line bg-surface text-ink-3">
                        <Icon className="size-3.5" />
                      </span>
                      <p className="text-sm font-medium text-ink">{titleCase(log.action.replace(/_/g, " "))}</p>
                      {log.detail && <p className="mt-0.5 text-[13px] text-ink-2">{log.detail}</p>}
                      {log.timestamp && <p className="mt-0.5 text-xs text-ink-3" title={formatDateTime(log.timestamp)}>{timeAgo(log.timestamp)}</p>}
                    </li>
                  );
                })}
              </ol>
              {logs.length > 8 && (
                <div className="px-5 pb-4">
                  <Button variant="ghost" size="sm" onClick={() => setShowAll((s) => !s)}>
                    {showAll ? "Show less" : `Show all ${logs.length}`}
                  </Button>
                </div>
              )}
              <div className="h-3" />
            </>
          )}
        </Card>

        <Card>
          <CardHeader title="Preferences" subtitle="Saved on this device" />
          <div className="space-y-5 p-5">
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-2">Appearance</p>
              <Segmented
                aria-label="Theme"
                value={preference}
                onChange={(v: ThemePreference) => setPreference(v)}
                className="w-full [&>*]:flex-1 [&>*]:justify-center"
                options={[
                  { value: "light", label: <><Sun /> Light</> },
                  { value: "dark", label: <><Moon /> Dark</> },
                  { value: "system", label: <><Monitor /> Auto</> },
                ]}
              />
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-2">Keyboard</p>
              <button onClick={openShortcuts} className="flex w-full items-center justify-between rounded-xl border border-line px-3.5 py-3 text-left text-sm text-ink-2 transition-colors hover:border-line-strong hover:text-ink">
                See every shortcut
                <span className="flex gap-1"><Kbd>?</Kbd></span>
              </button>
              <p className="mt-2 text-xs text-ink-3">
                Tip: <Kbd>{modKey}</Kbd> <Kbd>K</Kbd> opens search from anywhere.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
