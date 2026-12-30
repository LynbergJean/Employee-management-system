import { useCallback, useMemo, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Dialog as D } from "radix-ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useHotkeys } from "@/hooks/useHotkeys";
import { cn } from "@/lib/utils";
import { EmployeeFormDialog } from "@/components/employees/EmployeeFormDialog";
import { AppActionsContext } from "./AppActions";
import { CommandPalette } from "./CommandPalette";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell() {
  const { canCreate, canView, canManageUsers, permissionsLoaded } = useAuth();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar") === "collapsed");
  const [mobileNav, setMobileNav] = useState(false);
  const [palette, setPalette] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [newPerson, setNewPerson] = useState(false);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      localStorage.setItem("sidebar", c ? "expanded" : "collapsed");
      return !c;
    });
  }, []);

  const actions = useMemo(
    () => ({
      openPalette: () => setPalette(true),
      openShortcuts: () => setShortcuts(true),
      openNewPerson: () => canCreate && setNewPerson(true),
    }),
    [canCreate],
  );

  const anyDialog = palette || shortcuts || newPerson;
  useHotkeys({ "mod+k": () => setPalette((p) => !p) });
  useHotkeys(
    {
      "?": () => setShortcuts(true),
      n: () => actions.openNewPerson(),
      "g o": () => navigate("/"),
      "g p": () => navigate("/people"),
      "g r": () => navigate("/reports"),
      "g s": () => navigate("/profile"),
      "g a": () => canManageUsers && navigate("/team"),
      "g t": toggleTheme,
      "[": toggleCollapsed,
    },
    !anyDialog,
  );

  return (
    <AppActionsContext.Provider value={actions}>
      <div className="flex min-h-dvh">
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 border-r border-line/70 bg-surface-2/60 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block",
            collapsed ? "w-[68px]" : "w-[264px]",
          )}
        >
          <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} />
        </aside>

        <D.Root open={mobileNav} onOpenChange={setMobileNav}>
          <D.Portal>
            <D.Overlay className="anim-overlay fixed inset-0 z-40 bg-black/40 lg:hidden" />
            <D.Content className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-line bg-surface-2 shadow-lg outline-none anim-sheet-left lg:hidden" aria-describedby={undefined}>
              <D.Title className="sr-only">Navigation</D.Title>
              <Sidebar collapsed={false} onNavigate={() => setMobileNav(false)} />
            </D.Content>
          </D.Portal>
        </D.Root>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenNav={() => setMobileNav(true)} />
          <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-8 pb-24 sm:px-6 lg:px-10">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {permissionsLoaded && !canView && !["/profile", "/team"].includes(location.pathname) ? <NoAccess /> : <Outlet />}
            </motion.div>
          </main>
        </div>
      </div>

      <CommandPalette open={palette} onOpenChange={setPalette} />
      <ShortcutsDialog open={shortcuts} onOpenChange={setShortcuts} />
      {canCreate && <EmployeeFormDialog mode="create" open={newPerson} onOpenChange={setNewPerson} />}
    </AppActionsContext.Provider>
  );
}

/** Shown in place of a page when the account can't view employee records. */
function NoAccess() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-line bg-surface text-ink-3">
        <Lock className="size-5" />
      </div>
      <h1 className="display mt-6 text-[36px] text-ink">No access to people yet</h1>
      <p className="mt-3 text-[15px] text-ink-2">
        Your login doesn't have the View permission. Ask an admin in your workspace to turn it on. It works as soon as they do, no need to sign in again.
      </p>
      <Button variant="secondary" className="mt-6" asChild>
        <Link to="/profile">See your permissions</Link>
      </Button>
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: React.ReactNode; title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-3 font-mono text-[11px] tracking-[0.14em] text-ink-3 uppercase">{eyebrow}</p>}
        <h1 className="display text-[44px] text-ink sm:text-[56px]">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
