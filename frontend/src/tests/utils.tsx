import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppRoutes } from "@/App";

/** A JWT-shaped token; only the payload is read client-side. */
export function fakeToken(email = "admin@demo.com") {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  return `${b64({ alg: "HS256" })}.${b64({ sub: email, exp: Math.floor(Date.now() / 1000) + 1800, iat: Math.floor(Date.now() / 1000) })}.sig`;
}

export const ALL = ["employees:read", "employees:create", "employees:update", "employees:delete", "users:manage"];
export const READ_ONLY = ["employees:read"];

/** What GET /auth/me returns for a signed-in account with these permissions. */
export function fakeMe(permissions: string[] = ALL, extra: Record<string, unknown> = {}) {
  return {
    id: "1",
    name: "Admin Demo",
    email: "admin@demo.com",
    permissions,
    is_owner: permissions.length === ALL.length,
    workspace: { id: "w1", name: "Demo Co" },
    activity_logs: [],
    ...extra,
  };
}

export const employees = [
  { employeeID: "EMP0000012345", name: "Jane Doe", email: "jane.doe@company.com", department: "Engineering", role: "Backend Developer", status: "Active", createdAt: "2026-05-19T17:52:36.451" },
  { employeeID: "EMP0000012346", name: "John Smith", email: "john.smith@company.com", department: "Engineering", role: "Manager", status: "On Leave", createdAt: "2026-05-20T10:00:00", updatedAt: "2026-06-01T10:00:00" },
  { employeeID: "EMP0000012350", name: "Ana Lima", email: "ana@company.com", department: "Finance", role: "Analyst", status: "Active", createdAt: "2026-06-02T09:00:00" },
];

export function renderApp(path = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <MemoryRouter initialEntries={[path]}>
              <AppRoutes />
            </MemoryRouter>
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}
