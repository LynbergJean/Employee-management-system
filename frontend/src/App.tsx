import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/layout/ProtectedRoute";
import { Login } from "@/pages/Login";
import { Register } from "@/pages/Register";
import { People } from "@/pages/People";
import { Profile } from "@/pages/Profile";
import { Team } from "@/pages/Team";
import { NotFound } from "@/pages/NotFound";

// Chart-heavy pages load on demand, so sign-in stays light.
const Overview = lazy(() => import("@/pages/Overview").then((m) => ({ default: m.Overview })));
const Reports = lazy(() => import("@/pages/Reports").then((m) => ({ default: m.Reports })));

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, err: unknown) => {
          const status = (err as { response?: { status?: number } })?.response?.status;
          return status !== undefined && status < 500 ? false : count < 2;
        },
      },
    },
  });
}

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-xl !border-line !bg-surface !text-ink !shadow-lg !font-sans",
          description: "!text-ink-2",
          actionButton: "!bg-ink !text-bg !rounded-lg !font-medium",
        },
      }}
    />
  );
}

const Fallback = () => <div className="skeleton h-64 w-full" aria-busy="true" />;

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<Suspense fallback={<Fallback />}><Overview /></Suspense>} />
          <Route path="people" element={<People />} />
          <Route path="reports" element={<Suspense fallback={<Fallback />}><Reports /></Suspense>} />
          <Route path="team" element={<Team />} />
          <Route path="profile" element={<Profile />} />
          {/* Old URLs keep working. */}
          <Route path="dashboard" element={<Navigate to="/" replace />} />
          <Route path="employees" element={<Navigate to="/people" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

const queryClient = makeQueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider delayDuration={300}>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
            <ThemedToaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
