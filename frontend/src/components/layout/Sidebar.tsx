import { NavLink } from "react-router-dom";
import { BarChart3, Keyboard, LayoutGrid, PanelLeftClose, PanelLeftOpen, Search, UserRound, Users } from "lucide-react";
import { useEmployees } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { Kbd, modKey } from "@/components/ui/kbd";
import { Tooltip } from "@/components/ui/tooltip";
import { Logo, LogoMark } from "./Logo";
import { useAppActions } from "./AppActions";

export const NAV = [
  { to: "/", label: "Overview", icon: LayoutGrid, keys: "G O", end: true },
  { to: "/people", label: "People", icon: Users, keys: "G P" },
  { to: "/reports", label: "Reports", icon: BarChart3, keys: "G R" },
  { to: "/profile", label: "Profile", icon: UserRound, keys: "G S" },
] as const;

export function Sidebar({ collapsed, onToggle, onNavigate }: { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const { data: employees, isLoading } = useEmployees();
  const { openPalette, openShortcuts } = useAppActions();

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "justify-between px-5")}>
        {collapsed ? <LogoMark /> : <Logo />}
        {onToggle && !collapsed && (
          <button onClick={onToggle} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Collapse sidebar">
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      <div className={cn("px-3 pb-3", collapsed && "px-2")}>
        <Tooltip content={collapsed ? `Search (${modKey}K)` : null} side="right">
          <button
            onClick={openPalette}
            className={cn(
              "flex h-9 w-full items-center gap-2 rounded-[10px] border border-line bg-surface text-[13px] text-ink-3 shadow-sm transition-colors hover:border-line-strong hover:text-ink-2",
              collapsed ? "justify-center" : "px-2.5",
            )}
            aria-label="Search and commands"
          >
            <Search className="size-4 shrink-0" />
            {!collapsed && (
              <>
                <span>Search or jump to…</span>
                <span className="ml-auto flex gap-0.5">
                  <Kbd>{modKey}</Kbd>
                  <Kbd>K</Kbd>
                </span>
              </>
            )}
          </button>
        </Tooltip>
      </div>

      <nav className={cn("flex-1 space-y-0.5 px-3", collapsed && "px-2")} aria-label="Main">
        {!collapsed && <p className="px-2.5 pt-2 pb-2 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">Workspace</p>}
        {NAV.map(({ to, label, icon: Icon, keys, ...rest }) => (
          <Tooltip key={to} content={collapsed ? label : null} side="right">
            <NavLink
              to={to}
              end={"end" in rest}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "group relative flex h-9 items-center gap-2.5 rounded-[10px] text-sm font-medium transition-colors",
                  collapsed ? "justify-center" : "px-2.5",
                  isActive ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:bg-surface-3/70 hover:text-ink",
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-r-full bg-accent" aria-hidden />}
                  <Icon className={cn("size-[18px] shrink-0", isActive ? "text-ink" : "text-ink-3 group-hover:text-ink-2")} />
                  {!collapsed && (
                    <>
                      <span>{label}</span>
                      {to === "/people" && !isLoading ? (
                        <span className="ml-auto rounded-md bg-surface-3 px-1.5 py-0.5 font-mono text-[11px] text-ink-2 tabular-nums">{employees.length}</span>
                      ) : (
                        <span className="ml-auto font-mono text-[10px] tracking-widest text-ink-3 opacity-0 transition-opacity group-hover:opacity-100">{keys}</span>
                      )}
                    </>
                  )}
                </>
              )}
            </NavLink>
          </Tooltip>
        ))}
      </nav>

      <div className={cn("space-y-1 p-3", collapsed && "px-2")}>
        <Tooltip content={collapsed ? "Keyboard shortcuts (?)" : null} side="right">
          <button
            onClick={openShortcuts}
            className={cn("flex h-9 w-full items-center gap-2.5 rounded-[10px] text-[13px] text-ink-3 hover:bg-surface-3/70 hover:text-ink", collapsed ? "justify-center" : "px-2.5")}
          >
            <Keyboard className="size-4 shrink-0" />
            {!collapsed && (
              <>
                Shortcuts <Kbd className="ml-auto">?</Kbd>
              </>
            )}
          </button>
        </Tooltip>
        {onToggle && collapsed && (
          <Tooltip content="Expand sidebar" side="right">
            <button onClick={onToggle} className="flex h-9 w-full items-center justify-center rounded-[10px] text-ink-3 hover:bg-surface-3/70 hover:text-ink" aria-label="Expand sidebar">
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
