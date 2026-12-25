import { useEffect, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { parseApiError } from "@/lib/api";
import { ID_PATTERN, STATUSES, countBy, nextEmployeeId } from "@/lib/people";
import { useCreateEmployee, useEmployees, useUpdateEmployee } from "@/lib/queries";
import type { Employee, EmployeeUpdate } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";

// Mirrors backend/app/models/employees.py so mistakes are caught before the request.
const schema = z.object({
  employeeID: z.string().trim().regex(ID_PATTERN, "Use EMP followed by 10 digits, like EMP0000000042"),
  name: z.string().trim().min(2, "Use at least 2 characters"),
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
  department: z.string().trim().min(1, "Pick or type a department"),
  role: z.string().trim().min(1, "Add a job title"),
  status: z.string().min(1),
});
type FormValues = z.infer<typeof schema>;
type Editable = Exclude<keyof FormValues, "employeeID">;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  employee?: Employee;
}

export function EmployeeFormDialog({ open, onOpenChange, mode, employee }: Props) {
  const { data: employees } = useEmployees();
  const create = useCreateEmployee();
  const update = useUpdateEmployee();

  const departments = useMemo(() => countBy(employees, (e) => e.department).map(([d]) => d), [employees]);
  const roles = useMemo(() => countBy(employees, (e) => e.role).map(([r]) => r), [employees]);

  const defaults = useMemo<FormValues>(
    () =>
      employee
        ? { employeeID: employee.employeeID, name: employee.name, email: employee.email, department: employee.department, role: employee.role, status: employee.status }
        : { employeeID: nextEmployeeId(employees), name: "", email: "", department: "", role: "", status: "Active" },
    // Only recompute when the dialog opens, not while it is being edited.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, employee?.employeeID],
  );

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults, mode: "onTouched" });
  const { register, handleSubmit, formState, reset, setError, setValue, watch, control } = form;
  const { errors, isSubmitting, dirtyFields } = formState;

  useEffect(() => {
    if (open) reset(defaults);
  }, [open, defaults, reset]);

  const department = watch("department");
  const statusOptions = useMemo(() => {
    const list: string[] = [...STATUSES];
    if (employee && !list.includes(employee.status)) list.push(employee.status);
    return list.map((s) => ({ value: s, label: s }));
  }, [employee]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (mode === "create") {
        const created = await create.mutateAsync(values);
        toast.success(`${created.name} added`, { description: `${created.role} · ${created.department}` });
      } else if (employee) {
        const changes: EmployeeUpdate = {};
        (Object.keys(dirtyFields) as (keyof FormValues)[]).forEach((k) => {
          if (k !== "employeeID") changes[k as Editable] = values[k as Editable];
        });
        if (Object.keys(changes).length === 0) return onOpenChange(false);
        await update.mutateAsync({ id: employee.employeeID, changes });
        toast.success("Changes saved", { description: values.name });
      }
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      if (e.status === 409) {
        setError("employeeID", { message: "That ID is already in use. Try the suggested one." });
        return;
      }
      let mapped = false;
      for (const [field, message] of Object.entries(e.fields)) {
        if (field in values) {
          setError(field as keyof FormValues, { message });
          mapped = true;
        }
      }
      if (!mapped) setError("root", { message: e.message });
    }
  };

  const changedCount = Object.keys(dirtyFields).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={mode === "create" ? "Add a person" : `Edit ${employee?.name ?? ""}`}
        description={mode === "create" ? "They'll appear in People right away." : "Only the fields you change are sent."}
        className="max-w-xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errors.root && (
            <div role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-2.5 text-sm text-bad">
              {errors.root.message}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.name?.message}>
              {(p) => <Input {...p} {...register("name")} placeholder="Jane Doe" autoComplete="off" autoFocus={mode === "create"} />}
            </Field>
            <Field label="Work email" error={errors.email?.message}>
              {(p) => <Input {...p} {...register("email")} type="email" placeholder="jane@company.com" autoComplete="off" />}
            </Field>
          </div>

          <Field
            label="Department"
            error={errors.department?.message}
            hint={departments.length > 0 && (
              <span className="flex flex-wrap gap-1.5 pt-0.5">
                {departments.slice(0, 6).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setValue("department", d, { shouldDirty: true, shouldValidate: true })}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                      department === d ? "border-ink bg-ink text-bg" : "border-line text-ink-2 hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {d}
                  </button>
                ))}
              </span>
            )}
          >
            {(p) => <Input {...p} {...register("department")} placeholder="Engineering" autoComplete="off" />}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Job title" error={errors.role?.message}>
              {(p) => (
                <>
                  <Input {...p} {...register("role")} placeholder="Backend Developer" list="role-suggestions" autoComplete="off" />
                  <datalist id="role-suggestions">
                    {roles.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
            <Field label="Status">
              {(p) => (
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => <Select id={p.id} value={field.value} onValueChange={(v) => field.onChange(v)} options={statusOptions} />}
                />
              )}
            </Field>
          </div>

          <Field
            label="Employee ID"
            error={errors.employeeID?.message}
            hint={mode === "edit" ? "IDs are permanent." : "Suggested from the highest ID in use."}
            action={
              mode === "create" && (
                <Tooltip content="Suggest the next free ID">
                  <button
                    type="button"
                    onClick={() => setValue("employeeID", nextEmployeeId(employees), { shouldValidate: true })}
                    className="flex items-center gap-1 text-xs font-medium text-ink-3 hover:text-ink"
                  >
                    <RefreshCw className="size-3" /> Suggest
                  </button>
                </Tooltip>
              )
            }
          >
            {(p) => <Input {...p} {...register("employeeID")} readOnly={mode === "edit"} className="font-mono tracking-wide read-only:bg-surface-2 read-only:text-ink-3" spellCheck={false} />}
          </Field>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-5">
            {mode === "edit" && <span className="mr-auto text-xs text-ink-3">{changedCount ? `${changedCount} unsaved change${changedCount > 1 ? "s" : ""}` : "No changes yet"}</span>}
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting} disabled={mode === "edit" && changedCount === 0}>
              {mode === "create" ? "Add person" : "Save changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
