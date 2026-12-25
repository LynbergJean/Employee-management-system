import { DropdownMenu as M } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;
export const MenuSub = M.Sub;

export const menuPanel =
  "anim-pop z-50 min-w-[200px] overflow-hidden rounded-xl border border-line bg-surface p-1 text-sm shadow-lg";

export function MenuContent({ className, align = "end", ...props }: M.DropdownMenuContentProps) {
  return (
    <M.Portal>
      <M.Content sideOffset={6} align={align} className={cn(menuPanel, className)} {...props} />
    </M.Portal>
  );
}

const itemClass =
  "relative flex h-9 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-ink outline-none select-none data-[disabled]:opacity-40 data-[highlighted]:bg-surface-3 [&_svg]:size-4 [&_svg]:text-ink-3";

export function MenuItem({ className, danger, shortcut, children, ...props }: M.DropdownMenuItemProps & { danger?: boolean; shortcut?: React.ReactNode }) {
  return (
    <M.Item className={cn(itemClass, danger && "text-bad data-[highlighted]:bg-bad-soft [&_svg]:text-bad", className)} {...props}>
      {children}
      {shortcut && <span className="ml-auto pl-4 text-xs text-ink-3">{shortcut}</span>}
    </M.Item>
  );
}

export function MenuCheckboxItem({ className, children, ...props }: M.DropdownMenuCheckboxItemProps) {
  return (
    <M.CheckboxItem className={cn(itemClass, "pl-8", className)} onSelect={(e) => e.preventDefault()} {...props}>
      <M.ItemIndicator className="absolute left-2.5">
        <Check className="!text-ink" />
      </M.ItemIndicator>
      {children}
    </M.CheckboxItem>
  );
}

export function MenuSubTrigger({ className, ...props }: M.DropdownMenuSubTriggerProps) {
  return <M.SubTrigger className={cn(itemClass, "data-[state=open]:bg-surface-3", className)} {...props} />;
}

export function MenuSubContent({ className, ...props }: M.DropdownMenuSubContentProps) {
  return (
    <M.Portal>
      <M.SubContent sideOffset={6} className={cn(menuPanel, className)} {...props} />
    </M.Portal>
  );
}

export function MenuLabel({ className, ...props }: M.DropdownMenuLabelProps) {
  return <M.Label className={cn("px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-ink-3 uppercase", className)} {...props} />;
}

export function MenuSeparator() {
  return <M.Separator className="-mx-1 my-1 h-px bg-line" />;
}
