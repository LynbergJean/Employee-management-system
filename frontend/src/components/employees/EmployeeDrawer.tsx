import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Copy, Mail, Pencil, Trash2, X, CalendarPlus, History, Building2, BriefcaseBusiness, Hash } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useAuth } from "@/context/AuthContext";
import { useHotkeys } from "@/hooks/useHotkeys";
import { formatDate, formatDateTime, timeAgo } from "@/lib/format";
import { STATUSES } from "@/lib/people";
import { useUpdateEmployee } from "@/lib/queries";
import { parseApiError } from "@/lib/api";
import type { Employee } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger } from "@/components/ui/menu";
import { Tooltip } from "@/components/ui/tooltip";
import { EmployeeFormDialog } from "./EmployeeFormDialog";
import { useDeletePeople } from "./useDeletePeople";

interface Props {
  employee: Employee | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
}

export function copy(text: string, what: string) {
  navigator.clipboard?.writeText(text).then(
    () => toast.success(`${what} copied`, { description: text }),
    () => toast.error("Couldn't copy to the clipboard"),
  );
}

export function EmployeeDrawer({ employee, onClose, onPrev, onNext, position }: Props) {
  const { canEdit, canDelete } = useAuth();
  const [editing, setEditing] = useState(false);
  const update = useUpdateEmployee();
  const deletePeople = useDeletePeople();

  useHotkeys(
    {
      arrowup: () => onPrev?.(),
      k: () => onPrev?.(),
      arrowdown: () => onNext?.(),
      j: () => onNext?.(),
      e: () => canEdit && setEditing(true),
    },
    !!employee && !editing,
  );

  const setStatus = async (status: string) => {
    if (!employee || status === employee.status) return;
    try {
      await update.mutateAsync({ id: employee.employeeID, changes: { status } });
      toast.success(`${employee.name} is now ${status}`);
    } catch (err) {
      toast.error("Couldn't update status", { description: parseApiError(err).message });
    }
  };

  return (
    <>
      <D.Root open={!!employee} onOpenChange={(o) => !o && onClose()}>
        {employee && (
          <SheetContent label={`${employee.name} details`}>
            <div className="flex h-14 shrink-0 items-center gap-1 border-b border-line px-4">
              <Tooltip content={<span>Previous <Kbd className="ml-1 border-ink-2 bg-transparent text-bg">K</Kbd></span>}>
                <Button variant="ghost" size="icon-sm" onClick={onPrev} disabled={!onPrev} aria-label="Previous person">
                  <ChevronUp />
                </Button>
              </Tooltip>
              <Tooltip content={<span>Next <Kbd className="ml-1 border-ink-2 bg-transparent text-bg">J</Kbd></span>}>
                <Button variant="ghost" size="icon-sm" onClick={onNext} disabled={!onNext} aria-label="Next person">
                  <ChevronDown />
                </Button>
              </Tooltip>
              {position && (
                <span className="ml-1 font-mono text-xs text-ink-3 tabular-nums">
                  {position.index + 1} / {position.total}
                </span>
              )}
              <D.Close asChild>
                <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Close">
                  <X />
                </Button>
              </D.Close>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="relative overflow-hidden border-b border-line px-6 pt-8 pb-6">
                <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-accent/10 blur-3xl" aria-hidden />
                <Avatar name={employee.name} seed={employee.employeeID} size="xl" />
                <h2 className="display mt-5 text-[40px] text-ink">{employee.name}</h2>
                <p className="mt-2 text-[15px] text-ink-2">
                  {employee.role} <span className="text-ink-3">in</span> {employee.department}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {canEdit ? (
                    <Menu>
                      <MenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Change status">
                        <span className="flex items-center gap-1">
                          <StatusBadge status={employee.status} />
                          <ChevronDown className="size-3.5 text-ink-3" />
                        </span>
                      </MenuTrigger>
                      <MenuContent align="start">
                        <MenuLabel>Set status</MenuLabel>
                        {STATUSES.map((s) => (
                          <MenuItem key={s} onSelect={() => setStatus(s)}>
                            <StatusBadge status={s} />
                          </MenuItem>
                        ))}
                      </MenuContent>
                    </Menu>
                  ) : (
                    <StatusBadge status={employee.status} />
                  )}
                  <span className="text-xs text-ink-3">Joined {timeAgo(employee.createdAt)}</span>
                </div>
              </div>

              <dl className="divide-y divide-line px-6">
                <Row icon={<Mail />} label="Email">
                  <a href={`mailto:${employee.email}`} className="truncate text-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent">
                    {employee.email}
                  </a>
                  <CopyBtn onClick={() => copy(employee.email, "Email")} />
                </Row>
                <Row icon={<Hash />} label="Employee ID">
                  <span className="font-mono text-sm tracking-wide">{employee.employeeID}</span>
                  <CopyBtn onClick={() => copy(employee.employeeID, "ID")} />
                </Row>
                <Row icon={<Building2 />} label="Department">{employee.department}</Row>
                <Row icon={<BriefcaseBusiness />} label="Job title">{employee.role}</Row>
              </dl>

              <div className="px-6 pt-6 pb-8">
                <p className="mb-4 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">History</p>
                <ol className="relative space-y-5 border-l border-line pl-6">
                  {employee.updatedAt && (
                    <TimelineItem icon={<History />} title="Record updated" when={employee.updatedAt} />
                  )}
                  <TimelineItem icon={<CalendarPlus />} title={`Added to ${employee.department}`} when={employee.createdAt} />
                </ol>
              </div>
            </div>

            {(canEdit || canDelete) && (
              <div className="flex shrink-0 items-center gap-2 border-t border-line bg-surface-2 px-4 py-3">
                {canDelete && (
                  <Button variant="danger-ghost" size="sm" onClick={() => { deletePeople([employee]); onClose(); }}>
                    <Trash2 /> Delete
                  </Button>
                )}
                {canEdit && (
                  <Button variant="primary" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
                    <Pencil /> Edit <Kbd className="ml-1 border-ink-2 bg-transparent text-bg">E</Kbd>
                  </Button>
                )}
              </div>
            )}
          </SheetContent>
        )}
      </D.Root>
      {employee && canEdit && <EmployeeFormDialog mode="edit" employee={employee} open={editing} onOpenChange={setEditing} />}
    </>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="group flex items-center gap-4 py-3.5">
      <dt className="flex w-32 shrink-0 items-center gap-2 text-[13px] text-ink-3 [&_svg]:size-4">
        {icon}
        {label}
      </dt>
      <dd className="flex min-w-0 flex-1 items-center gap-2 text-sm text-ink">{children}</dd>
    </div>
  );
}

function CopyBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="ml-auto grid size-7 place-items-center rounded-md text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-surface-3 hover:text-ink focus-visible:opacity-100" aria-label="Copy">
      <Copy className="size-3.5" />
    </button>
  );
}

function TimelineItem({ icon, title, when }: { icon: React.ReactNode; title: string; when: string }) {
  return (
    <li className="relative">
      <span className="absolute top-0 -left-[37px] grid size-6 place-items-center rounded-full border border-line bg-surface text-ink-3 [&_svg]:size-3.5">{icon}</span>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-ink-3">
        <time dateTime={when} title={formatDateTime(when)}>{formatDate(when)}</time> · {timeAgo(when)}
      </p>
    </li>
  );
}
