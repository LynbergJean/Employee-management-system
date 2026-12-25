import { Select as S } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { inputClass } from "./input";
import { menuPanel } from "./menu";

interface SelectProps {
  value: string;
  onValueChange: (v: string) => void;
  options: { value: string; label: React.ReactNode }[];
  id?: string;
  className?: string;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-label"?: string;
}

export function Select({ value, onValueChange, options, id, className, placeholder, ...aria }: SelectProps) {
  return (
    <S.Root value={value} onValueChange={onValueChange}>
      <S.Trigger id={id} className={cn(inputClass, "flex items-center justify-between gap-2 text-left", className)} {...aria}>
        <S.Value placeholder={placeholder} />
        <S.Icon>
          <ChevronDown className="size-4 text-ink-3" />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content position="popper" sideOffset={6} className={cn(menuPanel, "w-[var(--radix-select-trigger-width)]")}>
          <S.Viewport>
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                className="relative flex h-9 cursor-default items-center rounded-lg pr-8 pl-2.5 text-sm text-ink outline-none select-none data-[highlighted]:bg-surface-3"
              >
                <S.ItemText>{o.label}</S.ItemText>
                <S.ItemIndicator className="absolute right-2.5">
                  <Check className="size-4" />
                </S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
