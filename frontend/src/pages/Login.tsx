import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api, { parseApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/input";

const LAST_EMAIL = "ems.lastEmail";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const [email, setEmail] = useState(() => localStorage.getItem(LAST_EMAIL) ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lockedFor, setLockedFor] = useState(0);

  // Count down a rate-limit lockout from the server's Retry-After.
  useEffect(() => {
    if (lockedFor <= 0) return;
    const id = setTimeout(() => setLockedFor((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [lockedFor]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", { email: email.trim(), password });
      localStorage.setItem(LAST_EMAIL, email.trim());
      login(data.access_token);
      navigate(from, { replace: true });
    } catch (err) {
      const p = parseApiError(err, "Sign-in failed. Please try again.");
      if (p.retryAfter) setLockedFor(p.retryAfter);
      setError(p.status === 401 ? "That email and password don't match." : p.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout quote={<>The people<br />behind <em className="text-[#ff6a33]">the work.</em></>}>
      <h2 className="display text-[44px] text-ink">Welcome back</h2>
      <p className="mt-2 text-[15px] text-ink-2">Sign in to your workspace.</p>

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-3 text-sm text-bad">
          {error}
          {lockedFor > 0 && <span className="mt-1 block font-mono text-xs">You can try again in {lockedFor}s.</span>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Field label="Email">
          {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus={!email} />}
        </Field>
        <Field label="Password">
          {(p) => <PasswordInput {...p} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus={!!email} />}
        </Field>
        <Button type="submit" variant="primary" size="lg" className="group w-full" loading={loading} disabled={lockedFor > 0}>
          {lockedFor > 0 ? `Try again in ${lockedFor}s` : "Sign in"}
          {!loading && lockedFor <= 0 && <ArrowRight className="transition-transform group-hover:translate-x-0.5" />}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-2">
        New here?{" "}
        <Link to="/register" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
