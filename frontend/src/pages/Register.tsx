import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { toast } from "sonner";
import api, { parseApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/input";

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}
const LABELS = ["Too short", "Weak", "Okay", "Good", "Strong"];
const COLORS = ["bg-bad", "bg-bad", "bg-warn", "bg-good", "bg-good"];

export function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", workspace: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const score = useMemo(() => strength(form.password), [form.password]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: "" }));
  };

  const validate = () => {
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "Use at least 2 characters";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = "Enter a valid email address";
    if (form.password.length < 6) er.password = "Use at least 6 characters";
    if (form.confirm !== form.password) er.confirm = "Passwords don't match";
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;
    setLoading(true);
    const creds = { email: form.email.trim(), password: form.password };
    try {
      await api.post("/auth/register", { name: form.name.trim(), workspace_name: form.workspace.trim() || undefined, ...creds });
    } catch (err) {
      const p = parseApiError(err, "Couldn't create the account.");
      if (p.status === 409) setErrors({ email: "An account with this email already exists." });
      else if (Object.keys(p.fields).length) setErrors(p.fields);
      else setFormError(p.message);
      setLoading(false);
      return;
    }
    // Account created: sign straight in instead of making them type it all again.
    try {
      const { data } = await api.post("/auth/login", creds);
      login(data.access_token);
      toast.success(`Welcome to EMS, ${form.name.trim().split(" ")[0]}`);
      navigate("/", { replace: true });
    } catch {
      toast.success("Account created. Please sign in.");
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout quote={<>Every person,<br /><em className="text-[#ff6a33]">accounted for.</em></>}>
      <h2 className="display text-[44px] text-ink">Create an account</h2>
      <p className="mt-2 text-[15px] text-ink-2">You get your own private workspace with full access. Then you add your people and give each one a login.</p>

      {formError && (
        <div role="alert" className="mt-6 rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-3 text-sm text-bad">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
        <Field label="Full name" error={errors.name}>
          {(p) => <Input {...p} autoComplete="name" placeholder="Jane Doe" value={form.name} onChange={set("name")} autoFocus />}
        </Field>
        <Field label="Company or team name" error={errors.workspace_name} hint="Optional. You can leave it blank.">
          {(p) => <Input {...p} autoComplete="organization" placeholder="Acme Inc." value={form.workspace} onChange={set("workspace")} maxLength={80} />}
        </Field>
        <Field label="Work email" error={errors.email}>
          {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => (
            <div>
              <PasswordInput {...p} autoComplete="new-password" placeholder="At least 6 characters" value={form.password} onChange={set("password")} />
              {form.password && (
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex flex-1 gap-1" aria-hidden>
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className={cn("h-1 flex-1 rounded-full bg-surface-3 transition-colors", i < score && COLORS[score])} />
                    ))}
                  </div>
                  <span className="w-16 text-right text-xs text-ink-3">{LABELS[score]}</span>
                </div>
              )}
            </div>
          )}
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          {(p) => (
            <div className="relative">
              <Input {...p} type="password" autoComplete="new-password" placeholder="Type it again" value={form.confirm} onChange={set("confirm")} />
              {form.confirm && form.confirm === form.password && <Check className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-good" aria-label="Passwords match" />}
            </div>
          )}
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-2">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
