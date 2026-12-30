import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCountUp } from "@/hooks/useCountUp";
import { formatMonth, percent, timeAgo, parseDate } from "@/lib/format";
import { countBy, hiredWithin, monthlySeries } from "@/lib/people";
import { useEmployees, useMe } from "@/lib/queries";
import type { Employee } from "@/lib/types";
import { cn, firstName, plural } from "@/lib/utils";
import { PageHeader } from "@/components/layout/AppShell";
import { useAppActions } from "@/components/layout/AppActions";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/card";
import { ChartCard } from "@/components/charts/ChartCard";
import { DepartmentBars, HeadcountArea, Sparkline, StatusMix } from "@/components/charts/charts";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Working late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());

export function Overview() {
  const { email, canCreate } = useAuth();
  const { data: me } = useMe();
  const { data: employees, isLoading } = useEmployees();
  const { openNewPerson } = useAppActions();

  const stats = useMemo(() => {
    const months = monthlySeries(employees, 12);
    const active = employees.filter((e) => e.status.toLowerCase() === "active").length;
    const recent = hiredWithin(employees, 30);
    const prior = hiredWithin(employees, 60, 30);
    const departments = countBy(employees, (e) => e.department);
    return { months, active, recent, prior, departments };
  }, [employees]);

  const recentHires = useMemo(
    () => [...employees].sort((a, b) => (parseDate(b.createdAt)?.getTime() ?? 0) - (parseDate(a.createdAt)?.getTime() ?? 0)).slice(0, 6),
    [employees],
  );
  const recentlyUpdated = useMemo(
    () =>
      employees
        .filter((e) => e.updatedAt)
        .sort((a, b) => (parseDate(b.updatedAt)?.getTime() ?? 0) - (parseDate(a.updatedAt)?.getTime() ?? 0))
        .slice(0, 5),
    [employees],
  );

  const name = firstName(me?.name, email ?? undefined);
  const first = stats.months[0];
  const growth = first ? employees.length - (first.headcount - first.hires) : 0;

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={
          <>
            {greeting()}, <em className="text-accent">{name}</em>.
          </>
        }
        subtitle={
          isLoading ? (
            <Skeleton className="h-4 w-80" />
          ) : employees.length ? (
            <>
              You have <strong className="font-semibold text-ink">{plural(employees.length, "person", "people")}</strong> across{" "}
              <strong className="font-semibold text-ink">{plural(stats.departments.length, "department")}</strong>
              {stats.recent > 0 ? <>, and {plural(stats.recent, "new face")} this month.</> : "."}
            </>
          ) : (
            "Your directory is empty. Add someone to get started."
          )
        }
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link to="/reports">Full reports</Link>
            </Button>
            {canCreate && (
              <Button variant="accent" onClick={openNewPerson}>
                <Plus /> Add person
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Headcount" value={employees.length} loading={isLoading} aside={<Sparkline data={stats.months.map((m) => m.headcount)} />}>
          {growth > 0 ? <>+{growth} in 12 months</> : "Flat over 12 months"}
        </StatTile>
        <StatTile label="Active" value={stats.active} loading={isLoading}>
          {percent(stats.active, employees.length)} of everyone
        </StatTile>
        <StatTile label="Departments" value={stats.departments.length} loading={isLoading}>
          {stats.departments[0] ? <>Largest: {stats.departments[0][0]}</> : "None yet"}
        </StatTile>
        <StatTile label="Joined, last 30 days" value={stats.recent} loading={isLoading}>
          <Delta now={stats.recent} before={stats.prior} />
        </StatTile>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Headcount"
          subtitle="Total people at the end of each month, last 12 months"
          table={{ columns: ["Month", "Hired", "Headcount"], rows: stats.months.map((m) => [formatMonth(m.date, true), m.hires, m.headcount]) }}
        >
          {isLoading ? <Skeleton className="h-[240px] w-full" /> : <HeadcountArea data={stats.months} />}
        </ChartCard>

        <ChartCard
          title="Status"
          subtitle="Where everyone stands today"
          table={{ columns: ["Status", "People"], rows: countBy(employees, (e) => e.status).map(([s, n]) => [s, n]) }}
        >
          {isLoading ? <Skeleton className="h-24 w-full" /> : employees.length ? <StatusMix employees={employees} /> : <p className="text-sm text-ink-3">No data yet</p>}
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="By department"
          subtitle="Click a bar to see who's in it"
          table={{ columns: ["Department", "People"], rows: stats.departments.map(([d, n]) => [d, n]) }}
        >
          {isLoading ? <Skeleton className="h-40 w-full" /> : employees.length ? <DepartmentBars employees={employees} /> : <p className="text-sm text-ink-3">No data yet</p>}
        </ChartCard>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Newest people"
            subtitle="Most recently added"
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link to="/people">
                  Everyone <ArrowRight />
                </Link>
              </Button>
            }
          />
          <div className="grid gap-x-6 px-2 pt-2 pb-3 md:grid-cols-2">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="m-3 h-10" />)
              : recentHires.length === 0
                ? <EmptyState className="md:col-span-2" title="No one yet" />
                : recentHires.map((e) => <PersonRow key={e.employeeID} e={e} meta={`joined ${timeAgo(e.createdAt)}`} />)}
          </div>
          {recentlyUpdated.length > 0 && (
            <div className="border-t border-line px-5 pt-4 pb-4">
              <p className="mb-2 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">Recently changed</p>
              <div className="flex flex-wrap gap-2">
                {recentlyUpdated.map((e) => (
                  <Link
                    key={e.employeeID}
                    to={`/people?open=${e.employeeID}`}
                    className="flex items-center gap-2 rounded-full border border-line bg-surface-2 py-1 pr-3 pl-1 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <Avatar name={e.name} seed={e.employeeID} size="xs" />
                    {e.name}
                    <span className="text-ink-3">· {timeAgo(e.updatedAt)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function PersonRow({ e, meta }: { e: Employee; meta: string }) {
  return (
    <Link to={`/people?open=${e.employeeID}`} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2">
      <Avatar name={e.name} seed={e.employeeID} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink">{e.name}</p>
        <p className="truncate text-[13px] text-ink-3">
          {e.role} · {e.department}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <StatusBadge status={e.status} />
        <span className="text-[11px] text-ink-3">{meta}</span>
      </div>
    </Link>
  );
}

function StatTile({ label, value, loading, aside, children }: { label: string; value: number; loading?: boolean; aside?: React.ReactNode; children?: React.ReactNode }) {
  const shown = useCountUp(loading ? 0 : value);
  return (
    <Card className="relative overflow-hidden p-5">
      <p className="text-[13px] font-medium text-ink-3">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-10 w-20" />
      ) : (
        <p className="mt-2 text-[44px] leading-none font-semibold tracking-[-0.04em] text-ink tabular-nums">{shown.toLocaleString()}</p>
      )}
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="text-[13px] text-ink-2">{loading ? <Skeleton className="h-3.5 w-28" /> : children}</div>
        {aside && !loading && <div className="w-24 shrink-0">{aside}</div>}
      </div>
    </Card>
  );
}

/** Up is good for hires: green up, red down, neutral when flat. Icon + words, never color alone. */
function Delta({ now, before }: { now: number; before: number }) {
  const diff = now - before;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-1", diff > 0 ? "text-good" : diff < 0 ? "text-bad" : "text-ink-3")}>
      <Icon className="size-3.5" aria-hidden />
      {diff === 0 ? "Same as" : `${diff > 0 ? "+" : ""}${diff} vs`} the 30 days before
    </span>
  );
}
