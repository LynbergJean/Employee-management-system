import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { RowSelectionState, SortingState, VisibilityState } from "@tanstack/react-table";
import { toast } from "sonner";
import { CircleDot, Columns3, Download, LayoutGrid, Plus, Rows3, Rows4, Search, Table2, Trash2, Users, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useHotkeys } from "@/hooks/useHotkeys";
import { parseApiError } from "@/lib/api";
import { countBy, departmentSlots, downloadCsv, matchesQuery, seriesVar, STATUSES } from "@/lib/people";
import { useEmployees, useUpdateEmployee } from "@/lib/queries";
import type { Employee } from "@/lib/types";
import { cn, plural } from "@/lib/utils";
import { PageHeader } from "@/components/layout/AppShell";
import { useAppActions } from "@/components/layout/AppActions";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Skeleton } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuLabel, MenuTrigger } from "@/components/ui/menu";
import { Segmented } from "@/components/ui/segmented";
import { EmployeeDrawer } from "@/components/employees/EmployeeDrawer";
import { EmployeeFormDialog } from "@/components/employees/EmployeeFormDialog";
import { FacetFilter } from "@/components/employees/FacetFilter";
import { COLUMN_LABELS, PeopleTable, type Density } from "@/components/employees/PeopleTable";
import { useDeletePeople } from "@/components/employees/useDeletePeople";

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

function usePersisted<T extends string>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => (localStorage.getItem(key) as T) || initial);
  const set = useCallback((next: T) => {
    localStorage.setItem(key, next);
    setV(next);
  }, [key]);
  return [v, set] as const;
}

export function People() {
  const { canCreate, canEdit, canDelete } = useAuth();
  const { openNewPerson } = useAppActions();
  const { data: employees, isLoading, isError, error, refetch } = useEmployees();
  const update = useUpdateEmployee();
  const deletePeople = useDeletePeople();
  const [params, setParams] = useSearchParams();

  const q = params.get("q") ?? "";
  const depts = list(params.get("dept"));
  const statuses = list(params.get("status"));
  const roles = list(params.get("role"));
  const openId = params.get("open");

  const [view, setView] = usePersisted<"table" | "cards">("people.view", "table");
  const [density, setDensity] = usePersisted<Density>("people.density", "comfortable");
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => {
    try {
      return JSON.parse(localStorage.getItem("people.columns") || "{}");
    } catch {
      return {};
    }
  });
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [editing, setEditing] = useState<Employee | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => localStorage.setItem("people.columns", JSON.stringify(columnVisibility)), [columnVisibility]);

  const setParam = useCallback(
    (key: string, value: string | string[] | null) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const v = Array.isArray(value) ? value.join(",") : value;
          if (v) next.set(key, v);
          else next.delete(key);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const slots = useMemo(() => departmentSlots(employees), [employees]);

  const filtered = useMemo(
    () =>
      employees.filter(
        (e) =>
          matchesQuery(e, q) &&
          (depts.length === 0 || depts.includes(e.department)) &&
          (statuses.length === 0 || statuses.includes(e.status)) &&
          (roles.length === 0 || roles.includes(e.role)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employees, q, params],
  );

  // Facet counts reflect the other active filters, so numbers always add up.
  const facet = (key: "department" | "status" | "role", active: string[]) => {
    const base = employees.filter(
      (e) =>
        matchesQuery(e, q) &&
        (key === "department" || depts.length === 0 || depts.includes(e.department)) &&
        (key === "status" || statuses.length === 0 || statuses.includes(e.status)) &&
        (key === "role" || roles.length === 0 || roles.includes(e.role)),
    );
    const counts = new Map(countBy(base, (e) => e[key]));
    const all = new Set([...countBy(employees, (e) => e[key]).map(([v]) => v), ...active, ...(key === "status" ? STATUSES : [])]);
    return [...all].map((value) => ({ value, count: counts.get(value) ?? 0 })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  };

  const filtersActive = !!q || depts.length > 0 || statuses.length > 0 || roles.length > 0;
  const clearFilters = () => setParams((prev) => {
    const next = new URLSearchParams();
    if (prev.get("open")) next.set("open", prev.get("open")!);
    return next;
  }, { replace: true });

  const selected = useMemo(() => employees.filter((e) => rowSelection[e.employeeID]), [employees, rowSelection]);
  // Drop selections that are no longer visible (deleted or filtered away).
  useEffect(() => {
    const visible = new Set(filtered.map((e) => e.employeeID));
    if (Object.keys(rowSelection).some((id) => !visible.has(id))) {
      setRowSelection((s) => Object.fromEntries(Object.entries(s).filter(([id]) => visible.has(id))));
    }
  }, [filtered, rowSelection]);

  const ordered = view === "table" && order.length ? order : filtered.map((e) => e.employeeID);
  const openEmployee = employees.find((e) => e.employeeID === openId) ?? null;
  const openIndex = openEmployee ? ordered.indexOf(openEmployee.employeeID) : -1;
  const open = useCallback((e: Employee) => setParam("open", e.employeeID), [setParam]);
  const step = (dir: 1 | -1) => {
    const next = ordered[openIndex + dir];
    if (next) {
      setParam("open", next);
      setFocusedId(next);
    }
  };

  const moveFocus = (dir: 1 | -1) => {
    if (!ordered.length) return;
    const i = focusedId ? ordered.indexOf(focusedId) : -1;
    const next = ordered[Math.min(ordered.length - 1, Math.max(0, i + dir))];
    setFocusedId(next);
  };

  useHotkeys(
    {
      "/": () => searchRef.current?.focus(),
      j: () => moveFocus(1),
      arrowdown: () => moveFocus(1),
      k: () => moveFocus(-1),
      arrowup: () => moveFocus(-1),
      enter: () => {
        const e = employees.find((x) => x.employeeID === focusedId);
        if (e) open(e);
      },
      x: () => {
        if ((canEdit || canDelete) && focusedId) setRowSelection((s) => ({ ...s, [focusedId]: !s[focusedId] }));
      },
      escape: () => {
        if (Object.keys(rowSelection).length) setRowSelection({});
        else setFocusedId(null);
      },
    },
    !openEmployee && !editing,
  );

  const bulkStatus = async (status: string) => {
    const targets = selected.filter((e) => e.status !== status);
    const results = await Promise.allSettled(targets.map((e) => update.mutateAsync({ id: e.employeeID, changes: { status } })));
    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length) toast.error(`${failed.length} update(s) failed`, { description: parseApiError((failed[0] as PromiseRejectedResult).reason).message });
    else toast.success(`${plural(targets.length, "person", "people")} set to ${status}`);
    setRowSelection({});
  };

  const exportRows = selected.length ? selected : filtered;

  return (
    <>
      <PageHeader
        eyebrow={<>Directory · {isLoading ? "…" : plural(employees.length, "record")}</>}
        title="People"
        subtitle="Everyone in the company. Search, filter, and open anyone for the full record."
        actions={
          <>
            <Button variant="secondary" onClick={() => downloadCsv(exportRows, "people.csv")} disabled={!exportRows.length}>
              <Download /> Export{selected.length ? ` ${selected.length}` : filtersActive ? " filtered" : ""}
            </Button>
            {canCreate && (
              <Button variant="accent" onClick={openNewPerson}>
                <Plus /> Add person
              </Button>
            )}
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setParam("q", e.target.value || null)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  if (q) setParam("q", null);
                  else searchRef.current?.blur();
                }
                if (e.key === "Enter" || e.key === "ArrowDown") {
                  searchRef.current?.blur();
                  if (filtered[0]) setFocusedId(ordered[0] ?? filtered[0].employeeID);
                }
              }}
              placeholder="Search name, email, ID, title…"
              aria-label="Search people"
              className="h-9 w-full rounded-[10px] border border-line bg-surface pr-9 pl-9 text-sm text-ink outline-none placeholder:text-ink-3 hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]"
            />
            {q ? (
              <button onClick={() => setParam("q", null)} className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Clear search">
                <X className="size-3.5" />
              </button>
            ) : (
              <Kbd className="absolute top-1/2 right-2.5 -translate-y-1/2">/</Kbd>
            )}
          </div>

          <FacetFilter
            title="Department"
            options={facet("department", depts).map((o) => ({ ...o, swatch: <span className="size-2 rounded-full" style={{ background: seriesVar(slots.get(o.value) ?? -1) }} /> }))}
            selected={depts}
            onChange={(v) => setParam("dept", v)}
          />
          <FacetFilter title="Status" options={facet("status", statuses)} selected={statuses} onChange={(v) => setParam("status", v)} />
          <FacetFilter title="Job title" options={facet("role", roles)} selected={roles} onChange={(v) => setParam("role", v)} />
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Reset <X />
            </Button>
          )}

          <div className="ml-auto flex items-center gap-2">
            {view === "table" && (
              <>
                <Segmented
                  aria-label="Row density"
                  value={density}
                  onChange={setDensity}
                  options={[
                    { value: "comfortable", label: <Rows3 />, title: "Comfortable rows" },
                    { value: "compact", label: <Rows4 />, title: "Compact rows" },
                  ]}
                />
                <Menu>
                  <MenuTrigger asChild>
                    <Button variant="secondary" size="icon" aria-label="Choose columns">
                      <Columns3 />
                    </Button>
                  </MenuTrigger>
                  <MenuContent>
                    <MenuLabel>Columns</MenuLabel>
                    {Object.entries(COLUMN_LABELS).map(([id, label]) => (
                      <MenuCheckboxItem
                        key={id}
                        checked={columnVisibility[id] !== false}
                        onCheckedChange={(v) => setColumnVisibility((c) => ({ ...c, [id]: !!v }))}
                      >
                        {label}
                      </MenuCheckboxItem>
                    ))}
                  </MenuContent>
                </Menu>
              </>
            )}
            <Segmented
              aria-label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "table", label: <><Table2 /> <span className="hidden sm:inline">Table</span></>, title: "Table view" },
                { value: "cards", label: <><LayoutGrid /> <span className="hidden sm:inline">Cards</span></>, title: "Card view" },
              ]}
            />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton />
        ) : isError ? (
          <EmptyState
            icon={<CircleDot />}
            title="Couldn't load people"
            body={parseApiError(error).message}
            action={<Button onClick={() => refetch()}>Try again</Button>}
          />
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<Users />}
            title="No one here yet"
            body={canCreate ? "Add your first person and they'll show up here." : "Nobody has been added yet."}
            action={canCreate && <Button variant="accent" onClick={openNewPerson}><Plus /> Add person</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title="No matches"
            body={q ? <>Nobody matches “{q}” with these filters.</> : "Nobody matches these filters."}
            action={<Button onClick={clearFilters}>Clear filters</Button>}
          />
        ) : view === "table" ? (
          <PeopleTable
            data={filtered}
            canEdit={canEdit}
            canDelete={canDelete}
            density={density}
            sorting={sorting}
            onSortingChange={setSorting}
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
            focusedId={focusedId}
            onFocus={setFocusedId}
            onOpen={open}
            onEdit={setEditing}
            onDelete={deletePeople}
            query={q}
            onOrderChange={setOrder}
          />
        ) : (
          <CardsView people={filtered} slots={slots} onOpen={open} />
        )}
      </Card>

      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-ink/10 bg-ink p-1.5 pl-4 text-bg shadow-lg"
            role="toolbar"
            aria-label="Bulk actions"
          >
            <span className="mr-2 text-sm font-medium tabular-nums">{selected.length} selected</span>
            {canEdit && <Menu>
              <MenuTrigger asChild>
                <button className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-bg/80 hover:bg-bg/10 hover:text-bg">
                  <CircleDot className="size-4" /> Set status
                </button>
              </MenuTrigger>
              <MenuContent align="center" side="top">
                {STATUSES.map((s) => (
                  <MenuItem key={s} onSelect={() => bulkStatus(s)}>
                    <StatusBadge status={s} />
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>}
            <button onClick={() => downloadCsv(selected, "people-selection.csv")} className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-bg/80 hover:bg-bg/10 hover:text-bg">
              <Download className="size-4" /> Export
            </button>
            {canDelete && (
              <button
                onClick={() => {
                  deletePeople(selected);
                  setRowSelection({});
                }}
                className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-[#ff8a75] hover:bg-bg/10"
              >
                <Trash2 className="size-4" /> Delete
              </button>
            )}
            <span className="mx-1 h-5 w-px bg-bg/15" />
            <button onClick={() => setRowSelection({})} className="grid size-8 place-items-center rounded-lg text-bg/60 hover:bg-bg/10 hover:text-bg" aria-label="Clear selection">
              <X className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <EmployeeDrawer
        employee={openEmployee}
        onClose={() => setParam("open", null)}
        onPrev={openIndex > 0 ? () => step(-1) : undefined}
        onNext={openIndex >= 0 && openIndex < ordered.length - 1 ? () => step(1) : undefined}
        position={openIndex >= 0 ? { index: openIndex, total: ordered.length } : undefined}
      />
      {canEdit && editing && <EmployeeFormDialog mode="edit" employee={editing} open onOpenChange={(o) => !o && setEditing(null)} />}
    </>
  );
}

function CardsView({ people, slots, onOpen }: { people: Employee[]; slots: Map<string, number>; onOpen: (e: Employee) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, Employee[]>();
    for (const p of people) m.set(p.department, [...(m.get(p.department) ?? []), p]);
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  }, [people]);

  return (
    <div className="space-y-8 p-5">
      {groups.map(([dept, members]) => (
        <section key={dept}>
          <h2 className="mb-3 flex items-center gap-2.5">
            <span className="size-2.5 rounded-full" style={{ background: seriesVar(slots.get(dept) ?? -1) }} aria-hidden />
            <span className="display text-2xl text-ink">{dept}</span>
            <span className="font-mono text-xs text-ink-3">{members.length}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {members.map((e, i) => (
              <motion.button
                key={e.employeeID}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 12) * 0.025 }}
                onClick={() => onOpen(e)}
                className="group flex items-center gap-3.5 rounded-xl border border-line bg-surface p-4 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md"
              >
                <Avatar name={e.name} seed={e.employeeID} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{e.name}</p>
                  <p className="truncate text-[13px] text-ink-3">{e.role}</p>
                </div>
                <StatusBadge status={e.status} className={cn(e.status === "Active" && "opacity-0 group-hover:opacity-100")} />
              </motion.button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-line" aria-busy="true" aria-label="Loading people">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="hidden h-3.5 w-28 md:block" />
          <Skeleton className="hidden h-3.5 w-24 md:block" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
