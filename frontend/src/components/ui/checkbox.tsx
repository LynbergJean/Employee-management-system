import { Checkbox as C } from "radix-ui";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({ className, checked, ...props }: C.CheckboxProps) {
  return (
    <C.Root
      checked={checked}
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-[5px] border border-line-strong bg-surface transition-colors hover:border-ink-3 data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=indeterminate]:border-ink data-[state=indeterminate]:bg-ink",
        className,
      )}
      {...props}
    >
      <C.Indicator className="text-bg">
        {checked === "indeterminate" ? <Minus className="size-3" strokeWidth={3} /> : <Check className="size-3" strokeWidth={3} />}
      </C.Indicator>
    </C.Root>
  );
}
