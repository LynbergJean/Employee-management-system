import { useEffect, useMemo, useRef } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Copy, Eye, Mail, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { formatDate, formatDateTime, parseDate, timeAgo } from "@/lib/format";
import type { Employee } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Select } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { copy } from "./EmployeeDrawer";

export type Density = "comfortable" | "compact";

interface Props {
  data: Employee[];
  canEdit: boolean;
  canDelete: boolean;
  density: Density;
  sorting: SortingState;
  onSortingChange: (s: SortingState) => void;
  rowSelection: RowSelectionState;
  onRowSelectionChange: (s: RowSelectionState) => void;
  columnVisibility: VisibilityState;
  onColumnVisibilityChange: (v: VisibilityState) => void;
  focusedId: string | null;
  onFocus: (id: string) => void;
  onOpen: (e: Employee) => void;
  onEdit: (e: Employee) => void;
  onDelete: (e: Employee[]) => void;
  query: string;
  /** Reports row ids in on-screen (sorted) order, for J/K navigation. */
  onOrderChange?: (ids: string[]) => void;
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-accent-soft px-0.5 text-ink">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

export const COLUMN_LABELS: Record<string, string> = {
  employeeID: "Employee ID",
  department: "Department",
  role: "Job title",
  status: "Status",
  createdAt: "Joined",
  updatedAt: "Last updated",
};

export function PeopleTable(props: Props) {
  const { data, canEdit, canDelete, density, focusedId, onFocus, onOpen, onEdit, onDelete, query } = props;
  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  const columns = useMemo<ColumnDef<Employee>[]>(
    () => [
      {
        id: "select",
        enableSorting: false,
        enableHiding: false,
        header: ({ table }) => (
          <Checkbox
            aria-label="Select all on this page"
            checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? "indeterminate" : false}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          />
        ),
        cell: ({ row }) => (
          <Checkbox aria-label={`Select ${row.original.name}`} checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />
        ),
      },
      {
        id: "name",
        accessorFn: (e) => e.name.toLowerCase(),
        header: "Person",
        enableHiding: false,
        cell: ({ row: { original: e } }) => (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={e.name} seed={e.employeeID} size={density === "compact" ? "xs" : "sm"} />
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">
                <Highlight text={e.name} query={query} />
              </p>
              {density === "comfortable" && (
                <p className="truncate text-[13px] text-ink-3">
                  <Highlight text={e.email} query={query} />
                </p>
              )}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "employeeID",
        header: "ID",
        cell: ({ getValue }) => (
          <span className="font-mono text-[12.5px] tracking-wide text-ink-2">
            <Highlight text={getValue<string>()} query={query} />
          </span>
        ),
      },
      {
        accessorKey: "department",
        header: "Department",
        cell: ({ getValue }) => <span className="text-ink-2"><Highlight text={getValue<string>()} query={query} /></span>,
      },
      {
        accessorKey: "role",
        header: "Job title",
        cell: ({ getValue }) => <span className="text-ink-2"><Highlight text={getValue<string>()} query={query} /></span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
      },
      {
        id: "createdAt",
        accessorFn: (e) => parseDate(e.createdAt)?.getTime() ?? 0,
        header: "Joined",
        cell: ({ row: { original: e } }) => (
          <Tooltip content={formatDateTime(e.createdAt)}>
            <span className="text-ink-2 tabular-nums">{formatDate(e.createdAt)}</span>
          </Tooltip>
        ),
      },
      {
        id: "updatedAt",
        accessorFn: (e) => parseDate(e.updatedAt)?.getTime() ?? 0,
        header: "Updated",
        cell: ({ row: { original: e } }) =>
          e.updatedAt ? (
            <Tooltip content={formatDateTime(e.updatedAt)}>
              <span className="text-ink-3">{timeAgo(e.updatedAt)}</span>
            </Tooltip>
          ) : (
            <span className="text-ink-3">—</span>
          ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row: { original: e } }) => (
          <div className="flex justify-end" onClick={(ev) => ev.stopPropagation()}>
            <Menu>
              <MenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${e.name}`} className="opacity-60 group-hover/row:opacity-100 data-[state=open]:opacity-100">
                  <MoreHorizontal />
                </Button>
              </MenuTrigger>
              <MenuContent>
                <MenuItem onSelect={() => onOpen(e)} shortcut="↵"><Eye /> View details</MenuItem>
                <MenuItem onSelect={() => copy(e.email, "Email")}><Copy /> Copy email</MenuItem>
                <MenuItem onSelect={() => (window.location.href = `mailto:${e.email}`)}><Mail /> Send email</MenuItem>
                {(canEdit || canDelete) && <MenuSeparator />}
                {canEdit && <MenuItem onSelect={() => onEdit(e)}><Pencil /> Edit</MenuItem>}
                {canDelete && <MenuItem danger onSelect={() => onDelete([e])}><Trash2 /> Delete</MenuItem>}
              </MenuContent>
            </Menu>
          </div>
        ),
      },
    ],
    [density, canEdit, canDelete, onDelete, onEdit, onOpen, query],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting: props.sorting, rowSelection: props.rowSelection, columnVisibility: { ...props.columnVisibility, select: canEdit || canDelete } },
    getRowId: (e) => e.employeeID,
    onSortingChange: (u) => props.onSortingChange(typeof u === "function" ? u(props.sorting) : u),
    onRowSelectionChange: (u) => props.onRowSelectionChange(typeof u === "function" ? u(props.rowSelection) : u),
    onColumnVisibilityChange: (u) => props.onColumnVisibilityChange(typeof u === "function" ? u(props.columnVisibility) : u),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: true,
    initialState: { pagination: { pageSize: 25 } },
  });

  const sortedRows = table.getSortedRowModel().rows;
  const { onOrderChange } = props;
  useEffect(() => {
    onOrderChange?.(sortedRows.map((r) => r.id));
  }, [sortedRows, onOrderChange]);

  // Keep the keyboard-focused row on the visible page and in view.
  useEffect(() => {
    if (!focusedId) return;
    const all = table.getSortedRowModel().rows;
    const idx = all.findIndex((r) => r.id === focusedId);
    if (idx < 0) return;
    const { pageSize, pageIndex } = table.getState().pagination;
    const page = Math.floor(idx / pageSize);
    if (page !== pageIndex) table.setPageIndex(page);
    requestAnimationFrame(() => tbodyRef.current?.querySelector(`[data-row-id="${focusedId}"]`)?.scrollIntoView({ block: "nearest" }));
  }, [focusedId, table]);

  const { pageIndex, pageSize } = table.getState().pagination;
  const total = data.length;
  const from = total ? pageIndex * pageSize + 1 : 0;
  const to = Math.min(total, (pageIndex + 1) * pageSize);
  const cellPad = density === "compact" ? "py-2" : "py-3";

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  return (
                    <th
                      key={h.id}
                      scope="col"
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                      className={cn(
                        "sticky top-0 z-10 border-b border-line bg-surface-2 px-3 py-2.5 text-left text-[12px] font-medium text-ink-3 first:pl-5 last:pr-5",
                        h.id === "select" && "w-10",
                        h.id === "actions" && "w-12",
                      )}
                    >
                      {h.isPlaceholder ? null : h.column.getCanSort() ? (
                        <button onClick={h.column.getToggleSortingHandler()} className="-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-surface-3 hover:text-ink">
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {sorted === "asc" ? <ArrowUp className="size-3.5 text-ink" /> : sorted === "desc" ? <ArrowDown className="size-3.5 text-ink" /> : <ChevronsUpDown className="size-3 opacity-50" />}
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody ref={tbodyRef}>
            {table.getRowModel().rows.map((row) => {
              const focused = row.id === focusedId;
              return (
                <tr
                  key={row.id}
                  data-row-id={row.id}
                  aria-selected={row.getIsSelected()}
                  onClick={() => {
                    onFocus(row.id);
                    onOpen(row.original);
                  }}
                  className={cn(
                    "group/row cursor-pointer transition-colors hover:bg-surface-2",
                    row.getIsSelected() && "bg-accent-soft/50 hover:bg-accent-soft/70",
                    focused && "bg-surface-2 shadow-[inset_3px_0_0_var(--accent)]",
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn("border-b border-line px-3 first:pl-5 last:pr-3", cellPad)}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13px] text-ink-3">
        <span className="tabular-nums">
          {from}–{to} of {total.toLocaleString()}
        </span>
        <div className="flex items-center gap-2">
          <span>Rows</span>
          <Select
            aria-label="Rows per page"
            value={String(pageSize)}
            onValueChange={(v) => table.setPageSize(Number(v))}
            options={[10, 25, 50, 100].map((n) => ({ value: String(n), label: n }))}
            className="h-8 w-[72px]"
          />
          <Button variant="secondary" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <Button variant="secondary" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
