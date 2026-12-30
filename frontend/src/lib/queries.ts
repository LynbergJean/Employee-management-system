import { useMemo, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { TOKEN_KEY } from "./api";
import { useAuth } from "@/context/AuthContext";
import type { CurrentUser, Employee, EmployeeCreate, EmployeeUpdate, Member, MemberCreate, Permission } from "./types";

export const keys = {
  employees: ["employees"] as const,
  me: ["me"] as const,
  members: ["members"] as const,
};

/* ------------------------------------------------------------------
   Deferred delete with undo.
   Rows vanish at once; the DELETE request is only sent after the undo
   window closes, so "Undo" restores the real record, createdAt and all.
   ------------------------------------------------------------------ */
const UNDO_MS = 6000;
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();
let snapshot: ReadonlySet<string> = new Set();

function emit() {
  snapshot = new Set(pending.keys());
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePendingDeletes() {
  return useSyncExternalStore(subscribe, () => snapshot);
}

// If the tab closes inside the undo window, still send the deletes.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (pending.size === 0) return;
    const token = localStorage.getItem(TOKEN_KEY);
    const base = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
    for (const id of pending.keys()) {
      fetch(`${base}/employees/${encodeURIComponent(id)}`, {
        method: "DELETE",
        keepalive: true,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => {});
    }
  });
}

export function useEmployees() {
  const pendingIds = usePendingDeletes();
  const { canView } = useAuth();
  const query = useQuery({
    queryKey: keys.employees,
    queryFn: async () => (await api.get<Employee[]>("/employees")).data,
    // Without the View permission the server says 403, so don't ask.
    enabled: canView,
  });
  const data = useMemo(
    () => (query.data ?? []).filter((e) => !pendingIds.has(e.employeeID)),
    [query.data, pendingIds],
  );
  return { ...query, data, isLoading: query.isPending };
}

export function useMe(enabled = true) {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => (await api.get<CurrentUser>("/auth/me")).data,
    enabled,
    staleTime: 30_000,
  });
}

/* Logins in your workspace (needs the Manage logins permission). */

export function useMembers(enabled = true) {
  return useQuery({
    queryKey: keys.members,
    queryFn: async () => (await api.get<Member[]>("/users")).data,
    enabled,
  });
}

export function useCreateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: MemberCreate) => (await api.post<Member>("/users", payload)).data,
    onSuccess: (created) => {
      qc.setQueryData<Member[]>(keys.members, (old) => (old ? [...old, created] : [created]));
      qc.invalidateQueries({ queryKey: keys.me });
    },
  });
}

export function useSetPermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, permissions }: { email: string; permissions: Permission[] }) =>
      (await api.put<Member>(`/users/${encodeURIComponent(email)}/permissions`, { permissions })).data,
    // Optimistic, so a switch flips the moment you click it.
    onMutate: async ({ email, permissions }) => {
      await qc.cancelQueries({ queryKey: keys.members });
      const previous = qc.getQueryData<Member[]>(keys.members);
      qc.setQueryData<Member[]>(keys.members, (old) => old?.map((m) => (m.email === email ? { ...m, permissions } : m)));
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(keys.members, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.members }),
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      await api.delete(`/users/${encodeURIComponent(email)}`);
      return email;
    },
    onSuccess: (email) => qc.setQueryData<Member[]>(keys.members, (old) => old?.filter((m) => m.email !== email)),
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EmployeeCreate) => (await api.post<Employee>("/employees", payload)).data,
    onSuccess: (created) => {
      qc.setQueryData<Employee[]>(keys.employees, (old) => (old ? [...old, created] : [created]));
      qc.invalidateQueries({ queryKey: keys.employees });
    },
  });
}

export function useUpdateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: EmployeeUpdate }) =>
      (await api.put<Employee>(`/employees/${encodeURIComponent(id)}`, changes)).data,
    // Optimistic: the table reflects the edit before the server answers.
    onMutate: async ({ id, changes }) => {
      await qc.cancelQueries({ queryKey: keys.employees });
      const previous = qc.getQueryData<Employee[]>(keys.employees);
      qc.setQueryData<Employee[]>(keys.employees, (old) =>
        old?.map((e) => (e.employeeID === id ? { ...e, ...changes, updatedAt: new Date().toISOString() } : e)),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(keys.employees, ctx.previous);
    },
    onSuccess: (updated) => {
      qc.setQueryData<Employee[]>(keys.employees, (old) =>
        old?.map((e) => (e.employeeID === updated.employeeID ? updated : e)),
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.employees }),
  });
}

export function useScheduleDelete() {
  const qc = useQueryClient();

  return {
    undoMs: UNDO_MS,
    /** Hides the rows now and deletes them when the undo window closes. */
    schedule(ids: string[], onFailed: (ids: string[]) => void) {
      for (const id of ids) {
        clearTimeout(pending.get(id));
        pending.set(
          id,
          setTimeout(async () => {
            try {
              await api.delete(`/employees/${encodeURIComponent(id)}`);
              qc.setQueryData<Employee[]>(keys.employees, (old) => old?.filter((e) => e.employeeID !== id));
            } catch {
              onFailed([id]);
            } finally {
              pending.delete(id);
              emit();
            }
          }, UNDO_MS),
        );
      }
      emit();
    },
    undo(ids: string[]) {
      for (const id of ids) {
        clearTimeout(pending.get(id));
        pending.delete(id);
      }
      emit();
    },
  };
}
