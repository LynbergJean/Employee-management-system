import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Download, Printer } from "lucide-react";
import { formatDate, formatMonth, parseDate, percent } from "@/lib/format";
import { countBy, departmentSlots, downloadCsv, monthlySeries, seriesVar } from "@/lib/people";
import { useEmployees } from "@/lib/queries";
import type { Employee } from "@/lib/types";
import { plural } from "@/lib/utils";
import { PageHeader } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/card";
import { ChartCard } from "@/components/charts/ChartCard";
import { DepartmentStatusStack, HiresColumns } from "@/components/charts/charts";

interface DeptRow {
  name: string;
  total: number;
  active: number;
  newest: Employee;
  roles: number;
}

export function Reports() {
  const { data: employees, isLoading } = useEmployees();

  const depts = useMemo<DeptRow[]>(() => {
    const m = new Map<string, Employee[]>();
    for (const e of employees) m.set(e.department, [...(m.get(e.department) ?? []), e]);
    return [...m.entries()]
      .map(([name, list]) => ({
        name,
        total: list.length,
        active: list.filter((e) => e.status.toLowerCase() === "active").length,
        newest: list.reduce((a, b) => ((parseDate(b.createdAt)?.getTime() ?? 0) > (parseDate(a.createdAt)?.getTime() ?? 0) ? b : a)),
        roles: new Set(list.map((e) => e.role)).size,
      }))
      .sort((a, b) => b.total - a.total);
  }, [employees]);

  const slots = useMemo(() => departmentSlots(employees), [employees]);
  const roles = useMemo(() => countBy(employees, (e) => e.role), [employees]);
  const months = useMemo(() => monthlySeries(employees, 12), [employees]);
  const maxDept = depts[0]?.total ?? 1;
  const maxRole = roles[0]?.[1] ?? 1;

  return (
    <>
      <PageHeader
        eyebrow={<>Workforce report · {formatDate(new Date().toISOString())}</>}
        title="Reports"
        subtitle={isLoading ? "Crunching numbers…" : `${plural(employees.length, "person", "people")}, ${plural(depts.length, "department")}, ${plural(roles.length, "distinct job title")}.`}
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()} className="no-print">
              <Printer /> Print
            </Button>
            <Button variant="primary" onClick={() => downloadCsv(employees, "workforce-report.csv")} disabled={!employees.length} className="no-print">
              <Download /> Export CSV
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      ) : employees.length === 0 ? (
        <Card>
          <EmptyState title="Nothing to report yet" body="Reports fill in as people are added." />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard
              title="Hires per month"
              subtitle="New records by the month they were added"
              table={{ columns: ["Month", "Hires"], rows: months.map((m) => [formatMonth(m.date, true), m.hires]) }}
            >
              <HiresColumns employees={employees} />
            </ChartCard>
            <ChartCard
              title="Status by department"
              subtitle="Headcount in each department, split by status"
              table={{
                columns: ["Department", "Active", "Total"],
                rows: depts.map((d) => [d.name, d.active, d.total]),
              }}
            >
              <DepartmentStatusStack employees={employees} />
            </ChartCard>
          </div>

          <Card className="mt-4 overflow-hidden">
            <CardHeader title="Departments" subtitle="Size, share and activity at a glance" />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-surface-2 text-[12px] text-ink-3">
                  <tr className="border-y border-line">
                    <th className="px-5 py-2.5 text-left font-medium">Department</th>
                    <th className="px-3 py-2.5 text-right font-medium">People</th>
                    <th className="w-[28%] px-3 py-2.5 text-left font-medium">Share</th>
                    <th className="px-3 py-2.5 text-right font-medium">Active</th>
                    <th className="px-3 py-2.5 text-right font-medium">Titles</th>
                    <th className="px-5 py-2.5 text-left font-medium">Newest</th>
                  </tr>
                </thead>
                <tbody>
                  {depts.map((d) => (
                    <tr key={d.name} className="border-b border-line last:border-0 hover:bg-surface-2">
                      <td className="px-5 py-3">
                        <Link to={`/people?dept=${encodeURIComponent(d.name)}`} className="flex items-center gap-2.5 font-medium text-ink hover:underline hover:decoration-line-strong hover:underline-offset-4">
                          <span className="size-2.5 rounded-full" style={{ background: seriesVar(slots.get(d.name) ?? -1) }} aria-hidden />
                          {d.name}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums">{d.total}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                            <div className="h-full rounded-full bg-[var(--series-1)]" style={{ width: `${(d.total / maxDept) * 100}%` }} />
                          </div>
                          <span className="w-10 text-right font-mono text-xs text-ink-3 tabular-nums">{percent(d.total, employees.length)}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-ink-2 tabular-nums">{percent(d.active, d.total)}</td>
                      <td className="px-3 py-3 text-right font-mono text-ink-2 tabular-nums">{d.roles}</td>
                      <td className="px-5 py-3">
                        <Link to={`/people?open=${d.newest.employeeID}`} className="text-ink-2 hover:text-ink">
                          {d.newest.name} <span className="text-ink-3">· {formatDate(d.newest.createdAt)}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="mt-4">
            <CardHeader title="Job titles" subtitle="How many people hold each title" />
            <ul className="grid gap-x-10 px-5 pt-4 pb-5 md:grid-cols-2">
              {roles.map(([role, n]) => (
                <li key={role} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 border-b border-line py-2.5 last:border-0 md:[&:nth-last-child(2)]:border-0">
                  <Link to={`/people?role=${encodeURIComponent(role)}`} className="truncate text-sm text-ink hover:underline hover:underline-offset-4">
                    {role}
                  </Link>
                  <span className="font-mono text-sm text-ink tabular-nums">{n}</span>
                  <div className="col-span-2 h-1 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-[var(--series-1)]" style={{ width: `${(n / maxRole) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </>
  );
}
