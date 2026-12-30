import { Menu as MenuIcon, Moon, Plus, Search, Sun } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Kbd, modKey } from "@/components/ui/kbd";
import { LogoMark } from "./Logo";
import { UserMenu } from "./UserMenu";
import { useAppActions } from "./AppActions";

export function Topbar({ onOpenNav }: { onOpenNav: () => void }) {
  const { canCreate } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { openPalette, openNewPerson } = useAppActions();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line/70 bg-bg/80 px-4 backdrop-blur-md lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenNav} aria-label="Open navigation">
        <MenuIcon />
      </Button>
      <LogoMark className="lg:hidden" />

      <button
        onClick={openPalette}
        className="ml-auto flex h-9 items-center gap-2 rounded-[10px] px-2.5 text-[13px] text-ink-3 hover:bg-surface-3 hover:text-ink lg:hidden"
        aria-label="Search"
      >
        <Search className="size-4" />
      </button>

      <div className="ml-auto hidden items-center gap-2 lg:flex">
        <span className="text-xs text-ink-3">
          Press <Kbd>{modKey}</Kbd> <Kbd>K</Kbd> to do anything
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {canCreate && (
          <Tooltip content={<span>New person <Kbd className="ml-1 border-ink-2 bg-transparent text-bg">N</Kbd></span>}>
            <Button variant="primary" size="sm" onClick={openNewPerson} className="hidden sm:inline-flex">
              <Plus /> New person
            </Button>
          </Tooltip>
        )}
        <Tooltip content={theme === "dark" ? "Light mode" : "Dark mode"}>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </Tooltip>
        <UserMenu />
      </div>
    </header>
  );
}
