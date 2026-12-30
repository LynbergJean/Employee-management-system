import { useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import { Dialog as D } from "radix-ui";
import { ArrowRight, Download, Keyboard, LogOut, Moon, Plus, Sun } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useEmployees } from "@/lib/queries";
import { downloadCsv } from "@/lib/people";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Kbd } from "@/components/ui/kbd";
import { NAV } from "./Sidebar";
import { useAppActions } from "./AppActions";

const itemClass =
  "flex h-11 cursor-default items-center gap-3 rounded-xl px-3 text-sm text-ink outline-none select-none data-[selected=true]:bg-surface-3 [&>svg]:size-4 [&>svg]:text-ink-3";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  const { canCreate, canManageUsers, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { data: employees } = useEmployees();
  const { openNewPerson, openShortcuts } = useAppActions();

  const run = (fn: () => void) => {
    onOpenChange(false);
    // Let the dialog close before the next one opens.
    setTimeout(fn, 0);
  };

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="anim-overlay fixed inset-0 z-40 bg-[#0e0e0c]/40 backdrop-blur-[2px] dark:bg-black/60" />
        <D.Content
          className="anim-pop fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-[640px] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-lg outline-none"
          aria-describedby={undefined}
        >
          <D.Title className="sr-only">Command palette</D.Title>
          <Command loop className="flex max-h-[min(560px,70vh)] flex-col">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <span className="display text-2xl text-accent" aria-hidden>
                ⁄
              </span>
              <Command.Input
                autoFocus
                placeholder="Search people, pages and actions…"
                className="h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
              />
              <Kbd>esc</Kbd>
            </div>
            <Command.List className="flex-1 overflow-y-auto overscroll-contain p-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-3 [&_[cmdk-group-heading]]:uppercase">
              <Command.Empty className="py-12 text-center text-sm text-ink-3">Nothing matches that. Try a name, an ID or a department.</Command.Empty>

              <Command.Group heading="Actions">
                {canCreate && (
                  <Command.Item className={itemClass} onSelect={() => run(openNewPerson)} keywords={["add", "create", "hire", "employee"]}>
                    <Plus /> Add a new person <Kbd className="ml-auto">N</Kbd>
                  </Command.Item>
                )}
                <Command.Item className={itemClass} onSelect={() => run(() => downloadCsv(employees))} keywords={["csv", "download", "export"]}>
                  <Download /> Export everyone as CSV
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(toggleTheme)} keywords={["theme", "dark", "light", "mode"]}>
                  {theme === "dark" ? <Sun /> : <Moon />} Switch to {theme === "dark" ? "light" : "dark"} mode
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(openShortcuts)} keywords={["keyboard", "help", "hotkeys"]}>
                  <Keyboard /> Keyboard shortcuts <Kbd className="ml-auto">?</Kbd>
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Go to">
                {NAV.filter((n) => !("needs" in n) || canManageUsers).map(({ to, label, icon: Icon, keys }) => (
                  <Command.Item key={to} className={itemClass} onSelect={() => run(() => navigate(to))}>
                    <Icon /> {label}
                    <span className="ml-auto font-mono text-[11px] tracking-widest text-ink-3">{keys}</span>
                  </Command.Item>
                ))}
              </Command.Group>

              {employees.length > 0 && (
                <Command.Group heading="People">
                  {employees.map((e) => (
                    <Command.Item
                      key={e.employeeID}
                      value={`${e.name} ${e.employeeID} ${e.email} ${e.department} ${e.role}`}
                      className={itemClass}
                      onSelect={() => run(() => navigate(`/people?open=${e.employeeID}`))}
                    >
                      <Avatar name={e.name} seed={e.employeeID} size="xs" />
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{e.name}</span>
                        <span className="text-ink-3"> · {e.role}, {e.department}</span>
                      </span>
                      <span className="ml-auto flex items-center gap-2">
                        <StatusBadge status={e.status} className="h-5" />
                        <ArrowRight className="size-3.5 text-ink-3" />
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              <Command.Group heading="Account">
                <Command.Item
                  className={itemClass}
                  onSelect={() =>
                    run(() => {
                      logout();
                      navigate("/login");
                    })
                  }
                  keywords={["logout", "log out", "sign out"]}
                >
                  <LogOut /> Sign out
                </Command.Item>
              </Command.Group>
            </Command.List>
            <div className="flex items-center gap-4 border-t border-line bg-surface-2 px-4 py-2.5 text-[11px] text-ink-3">
              <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
              <span className="flex items-center gap-1.5"><Kbd>↵</Kbd> open</span>
              <span className="ml-auto">Employee Management System</span>
            </div>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
