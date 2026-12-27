import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const overlay = "anim-overlay fixed inset-0 z-40 bg-[#0e0e0c]/40 backdrop-blur-[2px] dark:bg-black/60";

export function DialogContent({
  title,
  description,
  children,
  className,
  hideClose,
  ...props
}: D.DialogContentProps & { title: React.ReactNode; description?: React.ReactNode; hideClose?: boolean }) {
  return (
    <D.Portal>
      <D.Overlay className={overlay} />
      <D.Content
        className={cn(
          "anim-dialog fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-6 shadow-lg outline-none",
          className,
        )}
        {...props}
      >
        <div className="mb-5 pr-8">
          <D.Title className="display text-[28px] text-ink">{title}</D.Title>
          {description ? (
            <D.Description className="mt-2 text-sm text-ink-2">{description}</D.Description>
          ) : (
            <D.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</D.Description>
          )}
        </div>
        {children}
        {!hideClose && (
          <D.Close className="absolute top-5 right-5 grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </D.Close>
        )}
      </D.Content>
    </D.Portal>
  );
}

/** Right-hand drawer. */
export function SheetContent({ children, className, label, ...props }: D.DialogContentProps & { label: string }) {
  return (
    <D.Portal>
      <D.Overlay className={overlay} />
      <D.Content
        className={cn(
          "anim-sheet fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col border-l border-line bg-surface shadow-lg outline-none",
          className,
        )}
        {...props}
      >
        <D.Title className="sr-only">{label}</D.Title>
        <D.Description className="sr-only">{label}</D.Description>
        {children}
      </D.Content>
    </D.Portal>
  );
}
