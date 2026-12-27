import { useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";

export interface TableSpec {
  columns: string[];
  rows: (string | number)[][];
}

/** Every chart ships with a table view, so no value depends on reading color. */
export function ChartCard({ title, subtitle, table, children, className, footer }: { title: string; subtitle?: React.ReactNode; table: TableSpec; children: React.ReactNode; className?: string; footer?: React.ReactNode }) {
  const [mode, setMode] = useState<"chart" | "table">("chart");
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Segmented
            aria-label={`${title}: chart or table`}
            value={mode}
            onChange={setMode}
            className="h-8"
            options={[
              { value: "chart", label: <BarChart3 className="!size-3.5" />, title: "Chart" },
              { value: "table", label: <Table2 className="!size-3.5" />, title: "Table" },
            ]}
          />
        }
      />
      <div className="px-5 pt-4 pb-5">
        {mode === "chart" ? (
          children
        ) : (
          <div className="max-h-[320px] overflow-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface-2">
                <tr>
                  {table.columns.map((c, i) => (
                    <th key={c} className={`px-3 py-2 text-[12px] font-medium text-ink-3 ${i ? "text-right" : "text-left"}`}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    {r.map((cell, j) => (
                      <td key={j} className={`px-3 py-2 ${j ? "text-right font-mono text-[13px] tabular-nums text-ink" : "text-ink-2"}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {footer}
    </Card>
  );
}

export function ChartTooltip({ title, rows }: { title: React.ReactNode; rows: { label: string; value: React.ReactNode; color?: string }[] }) {
  return (
    <div className="min-w-[160px] rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] shadow-lg">
      <p className="mb-1.5 font-medium text-ink">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 py-0.5 text-ink-2">
          {r.color && <span className="size-2.5 rounded-[3px]" style={{ background: r.color }} />}
          <span>{r.label}</span>
          <span className="ml-auto pl-4 font-mono font-medium text-ink tabular-nums">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export const axisTick = { fill: "var(--ink-3)", fontSize: 12, fontFamily: "var(--font-sans)" };
