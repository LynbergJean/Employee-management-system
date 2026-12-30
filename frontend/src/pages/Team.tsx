import { useState } from "react";
import { Navigate } from "react-router-dom";
import { KeyRound, MoreHorizontal, Plus, RefreshCw, UserMinus, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { parseApiError } from "@/lib/api";
import { timeAgo, formatDateTime } from "@/lib/format";
import { useCreateMember, useMe, useMembers, useRemoveMember, useSetPermissions } from "@/lib/queries";
import { PERMISSIONS, type Member, type Permission } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/AppShell";
import { Avatar } from "@/components/ui/avatar";
import { Badge, RoleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Skeleton } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, PasswordInput } from "@/components/ui/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Tooltip } from "@/components/ui/tooltip";

/** A password that's easy to read out loud: no 0/O or 1/l. */
function generatePassword(length = 14) {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function copyQuietly(text: string, what: string) {
  // Unlike the usual copy helper, this never shows the text in the toast.
  navigator.clipboard?.writeText(text).then(
    () => toast.success(`${what} copied`),
    () => toast.error("Couldn't copy to the clipboard"),
  );
}

export function Team() {
  const { email: myEmail, can, canManageUsers, permissionsLoaded } = useAuth();
  const { data: me } = useMe();
  const { data: members = [], isLoading, isError, error } = useMembers(canManageUsers);
  const setPermissions = useSetPermissions();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);

  if (permissionsLoaded && !canManageUsers) return <Navigate to="/" replace />;

  const toggle = (m: Member, p: Permission, on: boolean) => {
    const next = on ? [...m.permissions, p] : m.permissions.filter((x) => x !== p);
    setPermissions.mutate(
      { email: m.email, permissions: next },
      {
        onSuccess: () => toast.success(`${m.name || m.email}: ${PERMISSIONS.find((x) => x.key === p)?.label} ${on ? "on" : "off"}`),
        onError: (err) => toast.error("Couldn't change that", { description: parseApiError(err).message }),
      },
    );
  };

  // Why a checkbox can't be clicked, or null if it can.
  const lockReason = (m: Member, p: Permission) => {
    if (m.is_owner) return "The owner always has every permission";
    if (m.email === myEmail) return "You can't change your own permissions";
    if (!can(p)) return "You can only give out permissions you have";
    return null;
  };

  return (
    <>
      <PageHeader
        eyebrow={<>Workspace · {me?.workspace?.name ?? "…"}</>}
        title="Team"
        subtitle="Create logins for the people who use EMS, and choose what each one can do. Changes apply right away, even to someone who's already signed in."
        actions={
          <Button variant="accent" onClick={() => setAdding(true)}>
            <Plus /> Add login
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : isError ? (
          <p className="p-5 text-sm text-bad">{parseApiError(error).message}</p>
        ) : members.length <= 1 ? (
          <>
            <MemberTable members={members} myEmail={myEmail} lockReason={lockReason} onToggle={toggle} onRemove={setRemoving} />
            <EmptyState
              icon={<Users />}
              title="It's just you so far"
              body="Add a login for each person who needs EMS. Start them on View only, and turn on more when they need it."
              action={<Button variant="secondary" onClick={() => setAdding(true)}><Plus /> Add the first login</Button>}
            />
          </>
        ) : (
          <MemberTable members={members} myEmail={myEmail} lockReason={lockReason} onToggle={toggle} onRemove={setRemoving} />
        )}
      </Card>

      <p className="mt-4 text-xs text-ink-3">
        There's no password reset. If someone forgets theirs, remove their login and add it again with a new password.
      </p>

      <AddLoginDialog open={adding} onOpenChange={setAdding} can={can} />
      <RemoveLoginDialog member={removing} onClose={() => setRemoving(null)} />
    </>
  );
}

function MemberTable({
  members,
  myEmail,
  lockReason,
  onToggle,
  onRemove,
}: {
  members: Member[];
  myEmail: string | null;
  lockReason: (m: Member, p: Permission) => string | null;
  onToggle: (m: Member, p: Permission, on: boolean) => void;
  onRemove: (m: Member) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-[11px] font-semibold tracking-wider text-ink-3 uppercase">
            <th className="px-5 py-3 font-semibold">Person</th>
            {PERMISSIONS.map(({ key, label, hint }) => (
              <th key={key} className="px-2 py-3 text-center font-semibold">
                <Tooltip content={hint}>
                  <span className="cursor-help underline decoration-dotted decoration-ink-3/50 underline-offset-4">{label}</span>
                </Tooltip>
              </th>
            ))}
            <th className="w-12 px-3 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const isMe = m.email === myEmail;
            return (
              <tr key={m.email} className="border-b border-line last:border-0 hover:bg-surface-2/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={m.name || m.email} seed={m.email} size="md" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate font-medium text-ink">
                        {m.name || "Unnamed"}
                        {isMe && <Badge>You</Badge>}
                      </p>
                      <p className="truncate font-mono text-xs text-ink-3">{m.email}</p>
                    </div>
                    <div className="ml-auto hidden pl-3 xl:block">
                      <RoleBadge user={m} />
                    </div>
                  </div>
                </td>
                {PERMISSIONS.map(({ key, label }) => {
                  const reason = lockReason(m, key);
                  const on = m.permissions.includes(key);
                  return (
                    <td key={key} className="px-2 py-3 text-center">
                      <Tooltip content={reason}>
                        <span className="inline-grid place-items-center p-1">
                          <Checkbox
                            checked={on}
                            disabled={!!reason}
                            onCheckedChange={(v) => onToggle(m, key, v === true)}
                            aria-label={`${label} for ${m.name || m.email}`}
                            className={cn("size-5 rounded-md", reason && "cursor-not-allowed opacity-50")}
                          />
                        </span>
                      </Tooltip>
                    </td>
                  );
                })}
                <td className="px-3 py-3 text-right">
                  {!m.is_owner && !isMe ? (
                    <Menu>
                      <MenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.name || m.email}`}>
                          <MoreHorizontal />
                        </Button>
                      </MenuTrigger>
                      <MenuContent align="end">
                        {m.createdAt && (
                          <p className="px-2.5 py-1.5 text-xs text-ink-3" title={formatDateTime(m.createdAt)}>
                            Added {timeAgo(m.createdAt)}
                          </p>
                        )}
                        <MenuItem danger onSelect={() => onRemove(m)}>
                          <UserMinus /> Remove login
                        </MenuItem>
                      </MenuContent>
                    </Menu>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AddLoginDialog({ open, onOpenChange, can }: { open: boolean; onOpenChange: (o: boolean) => void; can: (p: Permission) => boolean }) {
  const create = useCreateMember();
  const empty = { name: "", email: "", password: "" };
  const [form, setForm] = useState(empty);
  const [perms, setPerms] = useState<Permission[]>(["employees:read"]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const reset = () => {
    setForm(empty);
    setPerms(["employees:read"]);
    setErrors({});
    setFormError("");
  };
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "Use at least 2 characters";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = "Enter a valid email address";
    if (form.password.length < 6) er.password = "Use at least 6 characters";
    setErrors(er);
    if (Object.keys(er).length) return;

    const payload = { name: form.name.trim(), email: form.email.trim(), password: form.password, permissions: perms };
    try {
      const created = await create.mutateAsync(payload);
      toast.success(`Login created for ${created.name}`, {
        description: "Send them their email and password. You won't see the password again.",
        action: { label: "Copy both", onClick: () => copyQuietly(`Email: ${payload.email}\nPassword: ${payload.password}`, "Email and password") },
        duration: 12000,
      });
      reset();
      onOpenChange(false);
    } catch (err) {
      const p = parseApiError(err, "Couldn't create the login.");
      if (p.status === 409) setErrors({ email: "Someone already has a login with this email." });
      else if (Object.keys(p.fields).length) setErrors(p.fields);
      else setFormError(p.message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent title="Add a login" description="They sign in with this email and password, and can only do what you tick below." className="max-w-xl">
        {formError && (
          <div role="alert" className="mb-4 rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-2.5 text-sm text-bad">
            {formError}
          </div>
        )}
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.name}>
              {(p) => <Input {...p} autoComplete="off" placeholder="Sam Lee" value={form.name} onChange={set("name")} autoFocus />}
            </Field>
            <Field label="Email" error={errors.email}>
              {(p) => <Input {...p} type="email" autoComplete="off" placeholder="sam@company.com" value={form.email} onChange={set("email")} />}
            </Field>
          </div>
          <Field
            label="Password"
            error={errors.password}
            hint="At least 6 characters. You'll share it with them yourself."
            action={
              <button
                type="button"
                onClick={() => {
                  setForm((f) => ({ ...f, password: generatePassword() }));
                  setErrors((er) => ({ ...er, password: "" }));
                }}
                className="flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink"
              >
                <RefreshCw className="size-3" /> Make one for me
              </button>
            }
          >
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={form.password} onChange={set("password")} />}
          </Field>

          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-ink-2">What they can do</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PERMISSIONS.map(({ key, label, hint }) => {
                const allowed = can(key);
                const checked = perms.includes(key);
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors",
                      allowed ? "cursor-pointer hover:border-line-strong" : "cursor-not-allowed opacity-50",
                      checked && "border-ink/40 bg-surface-2",
                    )}
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={checked}
                      disabled={!allowed}
                      onCheckedChange={(v) => setPerms((ps) => (v === true ? [...ps, key] : ps.filter((x) => x !== key)))}
                    />
                    <span>
                      <span className="block text-sm font-medium text-ink">{label}</span>
                      <span className="block text-xs text-ink-3">{allowed ? hint : "You don't have this one, so you can't give it"}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={create.isPending}>
              <KeyRound /> Create login
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RemoveLoginDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const remove = useRemoveMember();
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Remove this login?"
        description={member ? `${member.name || member.email} won't be able to sign in any more, and anyone using it now is signed out on their next click. Employee records aren't touched.` : undefined}
      >
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Keep it
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            onClick={() =>
              member &&
              remove.mutate(member.email, {
                onSuccess: () => {
                  toast.success(`Removed ${member.name || member.email}`);
                  onClose();
                },
                onError: (err) => toast.error("Couldn't remove that login", { description: parseApiError(err).message }),
              })
            }
          >
            <UserMinus /> Remove login
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
