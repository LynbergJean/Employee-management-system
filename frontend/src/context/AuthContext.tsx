import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { AUTH_EXPIRED_EVENT, TOKEN_KEY } from "@/lib/api";
import { decodeToken, isExpired } from "@/lib/session";
import type { CurrentUser, Permission, TokenClaims } from "@/lib/types";

interface AuthContextValue {
  token: string | null;
  claims: TokenClaims | null;
  email: string | null;
  isAuthenticated: boolean;
  /** Loaded from /auth/me, so a change an admin makes shows up without signing in again. */
  permissionsLoaded: boolean;
  can: (permission: Permission) => boolean;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManageUsers: boolean;
  login: (token: string) => void;
  logout: (reason?: "expired" | "manual") => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readToken() {
  const t = localStorage.getItem(TOKEN_KEY);
  if (t && isExpired(decodeToken(t))) {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
  return t;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(readToken);
  const qc = useQueryClient();
  const claims = useMemo(() => decodeToken(token), [token]);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get<CurrentUser>("/auth/me")).data,
    enabled: !!token && !!claims,
    staleTime: 30_000,
  });
  const permissions = me.data?.permissions;

  const logout = useCallback(
    (reason: "expired" | "manual" = "manual") => {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      qc.clear();
      if (reason === "expired") {
        toast.warning("Your session ended", { description: "Sign in again to pick up where you left off.", id: "session-expired" });
      }
    },
    [qc],
  );

  const login = useCallback((t: string) => {
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
  }, []);

  // Server said 401 on an authed call.
  useEffect(() => {
    const onExpired = () => logout("expired");
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [logout]);

  // Sign out on schedule when the JWT runs out, and warn two minutes before.
  useEffect(() => {
    if (!claims?.exp) return;
    const msLeft = claims.exp * 1000 - Date.now();
    const warn = setTimeout(
      () => toast("Session ending soon", { description: "You'll be signed out in about 2 minutes.", id: "session-warn" }),
      Math.max(0, msLeft - 120_000),
    );
    const end = setTimeout(() => logout("expired"), Math.max(0, msLeft));
    return () => {
      clearTimeout(warn);
      clearTimeout(end);
    };
  }, [claims, logout]);

  // Keep tabs in sync: signing out in one signs out all.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY) setToken(readToken());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const has = new Set(permissions ?? []);
    const can = (p: Permission) => has.has(p);
    return {
      token,
      claims,
      email: claims?.sub ?? null,
      isAuthenticated: !!token && !!claims,
      permissionsLoaded: !!permissions,
      can,
      canView: can("employees:read"),
      canCreate: can("employees:create"),
      canEdit: can("employees:update"),
      canDelete: can("employees:delete"),
      canManageUsers: can("users:manage"),
      login,
      logout,
    };
  }, [token, claims, permissions, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
