import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CircleCheck, CircleMinus, CirclePause, CircleX } from "lucide-react";
import { formatMonth } from "@/lib/format";
import { countBy, monthlySeries, statusTone, type MonthBucket, type StatusTone } from "@/lib/people";
import type { Employee } from "@/lib/types";
import { axisTick, ChartTooltip } from "./ChartCard";

export const STATUS_COLOR: Record<StatusTone, string> = {
  good: "var(--good)",
  warn: "var(--warn)",
  neutral: "var(--ink-3)",
  bad: "var(--bad)",
};
const STATUS_ICON = { good: CircleCheck, warn: CirclePause, neutral: CircleMinus, bad: CircleX };

/** Cumulative headcount, single series: no legend, the title names it. */
export function HeadcountArea({ data, height = 240 }: { data: MonthBucket[]; height?: number }) {
  const rows = data.map((b) => ({ ...b, label: formatMonth(b.date) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="hc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.18} />
            <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--grid)" strokeWidth={1} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--line)" }} interval="preserveStartEnd" minTickGap={12} />
        <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
        <Tooltip
          cursor={{ stroke: "var(--ink-3)", strokeWidth: 1 }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={formatMonth((payload[0].payload as MonthBucket).date, true)}
                rows={[
                  { label: "Headcount", value: (payload[0].payload as MonthBucket).headcount, color: "var(--series-1)" },
                  { label: "Hired that month", value: (payload[0].payload as MonthBucket).hires },
                ]}
              />
            ) : null
          }
        />
        <Area
          type="monotone"
          dataKey="headcount"
          stroke="var(--series-1)"
          strokeWidth={2}
          fill="url(#hc-fill)"
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--series-1)" }}
          dot={false}
          animationDuration={900}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Sparkline({ data }: { data: number[] }) {
  const rows = data.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={36}>
      <AreaChart data={rows} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <Area type="monotone" dataKey="v" stroke="var(--series-1)" strokeWidth={2} fill="var(--series-1)" fillOpacity={0.1} dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bars, single series, value at the tip. Click a bar to filter People. */
export function DepartmentBars({ employees, limit = 8 }: { employees: Employee[]; limit?: number }) {
  const navigate = useNavigate();
  const rows = useMemo(() => {
    const counts = countBy(employees, (e) => e.department);
    const top = counts.slice(0, limit).map(([name, value]) => ({ name, value }));
    const rest = counts.slice(limit).reduce((s, [, v]) => s + v, 0);
    return rest ? [...top, { name: "Other", value: rest }] : top;
  }, [employees, limit]);

  return (
    <ResponsiveContainer width="100%" height={Math.max(120, rows.length * 40 + 8)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={8}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={{ ...axisTick, fill: "var(--ink-2)", fontSize: 13 }} tickLine={false} axisLine={false} width={112} />
        <Tooltip
          cursor={{ fill: "var(--surface-3)", opacity: 0.6 }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={payload[0].payload.name}
                rows={[
                  { label: "People", value: payload[0].payload.value, color: "var(--series-1)" },
                  { label: "Share", value: `${Math.round((payload[0].payload.value / employees.length) * 100)}%` },
                ]}
              />
            ) : null
          }
        />
        <Bar
          dataKey="value"
          fill="var(--series-1)"
          radius={[0, 4, 4, 0]}
          maxBarSize={24}
          className="cursor-pointer"
          onClick={(d) => {
            const name = (d as unknown as { name: string }).name;
            if (name !== "Other") navigate(`/people?dept=${encodeURIComponent(name)}`);
          }}
          animationDuration={700}
        >
          <LabelList dataKey="value" position="right" offset={8} style={{ fill: "var(--ink)", fontSize: 13, fontFamily: "var(--font-mono)" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** One segmented bar: a part-to-whole of status, with icon + label legend. */
export function StatusMix({ employees }: { employees: Employee[] }) {
  const parts = useMemo(() => countBy(employees, (e) => e.status).map(([status, n]) => ({ status, n, tone: statusTone(status) })), [employees]);
  const total = employees.length || 1;
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full" role="img" aria-label={parts.map((p) => `${p.status}: ${p.n}`).join(", ")}>
        {parts.map((p) => (
          <div key={p.status} className="h-full first:rounded-l-full last:rounded-r-full transition-[width] duration-700" style={{ width: `${(p.n / total) * 100}%`, background: STATUS_COLOR[p.tone] }} title={`${p.status}: ${p.n}`} />
        ))}
      </div>
      <ul className="mt-4 grid gap-2">
        {parts.map((p) => {
          const Icon = STATUS_ICON[p.tone];
          return (
            <li key={p.status} className="flex items-center gap-2 text-sm text-ink-2">
              <Icon className="size-4" style={{ color: STATUS_COLOR[p.tone] }} aria-hidden />
              {p.status}
              <span className="ml-auto font-mono text-ink tabular-nums">{p.n}</span>
              <span className="w-10 text-right font-mono text-xs text-ink-3 tabular-nums">{Math.round((p.n / total) * 100)}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function HiresColumns({ employees, months = 12 }: { employees: Employee[]; months?: number }) {
  const rows = useMemo(() => monthlySeries(employees, months).map((b) => ({ ...b, label: formatMonth(b.date) })), [employees, months]);
  const max = Math.max(...rows.map((r) => r.hires));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ top: 20, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--line)" }} interval="preserveStartEnd" minTickGap={8} />
        <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
        <Tooltip
          cursor={{ fill: "var(--surface-3)", opacity: 0.6 }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <ChartTooltip title={formatMonth((payload[0].payload as MonthBucket).date, true)} rows={[{ label: "Hires", value: (payload[0].payload as MonthBucket).hires, color: "var(--series-1)" }]} />
            ) : null
          }
        />
        <Bar dataKey="hires" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} animationDuration={700}>
          {/* Label only the peak month; the axis and tooltip carry the rest. */}
          <LabelList
            dataKey="hires"
            position="top"
            offset={6}
            content={(p) => {
              const { x, y, width, value } = p as { x: number; y: number; width: number; value: number };
              if (!value || value !== max) return null;
              return <text x={x + width / 2} y={y - 6} textAnchor="middle" fill="var(--ink)" fontSize={12} fontFamily="var(--font-mono)">{value}</text>;
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Department × status, stacked horizontally with 2px surface gaps. */
export function DepartmentStatusStack({ employees }: { employees: Employee[] }) {
  const { rows, statuses } = useMemo(() => {
    const statuses = countBy(employees, (e) => e.status).map(([s]) => s);
    const byDept = new Map<string, Record<string, number>>();
    for (const e of employees) {
      const r = byDept.get(e.department) ?? {};
      r[e.status] = (r[e.status] ?? 0) + 1;
      byDept.set(e.department, r);
    }
    const rows = [...byDept.entries()]
      .map(([name, r]) => ({ name, total: Object.values(r).reduce((a, b) => a + b, 0), ...r }))
      .sort((a, b) => b.total - a.total);
    return { rows, statuses };
  }, [employees]);

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2" aria-label="Legend">
        {statuses.map((s) => {
          const tone = statusTone(s);
          const Icon = STATUS_ICON[tone];
          return (
            <li key={s} className="flex items-center gap-1.5">
              <Icon className="size-3.5" style={{ color: STATUS_COLOR[tone] }} aria-hidden /> {s}
            </li>
          );
        })}
      </ul>
      <ResponsiveContainer width="100%" height={Math.max(120, rows.length * 40 + 8)}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={{ ...axisTick, fill: "var(--ink-2)", fontSize: 13 }} tickLine={false} axisLine={false} width={112} />
          <Tooltip
            cursor={{ fill: "var(--surface-3)", opacity: 0.6 }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <ChartTooltip
                  title={payload[0].payload.name}
                  rows={[
                    ...statuses.map((s) => ({ label: s, value: (payload[0].payload as Record<string, number>)[s] ?? 0, color: STATUS_COLOR[statusTone(s)] })),
                    { label: "Total", value: payload[0].payload.total },
                  ]}
                />
              ) : null
            }
          />
          {statuses.map((s, i) => (
            <Bar key={s} dataKey={s} stackId="a" fill={STATUS_COLOR[statusTone(s)]} stroke="var(--surface)" strokeWidth={2} maxBarSize={24} radius={i === statuses.length - 1 ? [0, 4, 4, 0] : 0} animationDuration={700}>
              {i === statuses.length - 1 && <LabelList dataKey="total" position="right" offset={8} style={{ fill: "var(--ink)", fontSize: 13, fontFamily: "var(--font-mono)" }} />}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
