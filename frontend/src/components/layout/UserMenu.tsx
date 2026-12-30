import { useNavigate } from "react-router-dom";
import { Keyboard, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { DropdownMenu as M } from "radix-ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme, type ThemePreference } from "@/context/ThemeContext";
import { useMe } from "@/lib/queries";
import { countdown } from "@/lib/format";
import { useNow } from "@/hooks/useNow";
import { Avatar } from "@/components/ui/avatar";
import { RoleBadge } from "@/components/ui/badge";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { useAppActions } from "./AppActions";

export function UserMenu() {
  const { email, claims, logout } = useAuth();
  const { data: me } = useMe();
  const { preference, setPreference } = useTheme();
  const { openShortcuts } = useAppActions();
  const navigate = useNavigate();
  const now = useNow(1000);
  const name = me?.name || email || "";
  const msLeft = claims?.exp ? claims.exp * 1000 - now : 0;

  return (
    <Menu>
      <MenuTrigger className="flex items-center gap-2 rounded-full p-0.5 pr-0.5 outline-none hover:ring-4 hover:ring-surface-3 focus-visible:ring-4 focus-visible:ring-accent-soft" aria-label="Account menu">
        <Avatar name={name} seed={email ?? undefined} size="sm" />
      </MenuTrigger>
      <MenuContent className="w-72">
        <div className="flex items-center gap-3 px-2.5 py-2.5">
          <Avatar name={name} seed={email ?? undefined} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{me?.name || "Signed in"}</p>
            <p className="truncate font-mono text-xs text-ink-3">{email}</p>
            {me?.workspace && <p className="mt-0.5 truncate text-xs text-ink-3">{me.workspace.name}</p>}
          </div>
        </div>
        <div className="flex items-center justify-between px-2.5 pb-2.5">
          {me && <RoleBadge user={me} />}
          {msLeft > 0 && (
            <span className="font-mono text-[11px] text-ink-3 tabular-nums" title="Time left before you're signed out">
              session {countdown(msLeft)}
            </span>
          )}
        </div>
        <MenuSeparator />
        <MenuItem onSelect={() => navigate("/profile")}>
          <UserRound /> Profile & activity
        </MenuItem>
        <MenuItem onSelect={openShortcuts} shortcut="?">
          <Keyboard /> Keyboard shortcuts
        </MenuItem>
        <MenuSeparator />
        <MenuLabel>Theme</MenuLabel>
        <M.RadioGroup value={preference} onValueChange={(v) => setPreference(v as ThemePreference)} className="grid grid-cols-3 gap-1 p-1">
          {([
            ["light", Sun, "Light"],
            ["dark", Moon, "Dark"],
            ["system", Monitor, "Auto"],
          ] as const).map(([v, Icon, label]) => (
            <M.RadioItem
              key={v}
              value={v}
              onSelect={(e) => e.preventDefault()}
              className="flex h-14 cursor-default flex-col items-center justify-center gap-1 rounded-lg border border-transparent text-xs text-ink-2 outline-none data-[highlighted]:bg-surface-3 data-[state=checked]:border-line data-[state=checked]:bg-surface-2 data-[state=checked]:text-ink"
            >
              <Icon className="size-4" />
              {label}
            </M.RadioItem>
          ))}
        </M.RadioGroup>
        <MenuSeparator />
        <MenuItem
          danger
          onSelect={() => {
            logout();
            navigate("/login");
          }}
        >
          <LogOut /> Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
