import { Popover } from "radix-ui";
import { Command } from "cmdk";
import { Check, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { menuPanel } from "@/components/ui/menu";

interface Props {
  title: string;
  options: { value: string; count: number; swatch?: React.ReactNode }[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export function FacetFilter({ title, options, selected, onChange }: Props) {
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]);

  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-dashed px-3 text-[13px] font-medium transition-colors",
          selected.length ? "border-line-strong bg-surface text-ink shadow-sm" : "border-line-strong text-ink-2 hover:bg-surface hover:text-ink",
        )}
      >
        <PlusCircle className="size-3.5 text-ink-3" />
        {title}
        {selected.length > 0 && (
          <>
            <span className="mx-1 h-4 w-px bg-line" />
            {selected.length > 2 ? (
              <span className="rounded-md bg-surface-3 px-1.5 text-xs">{selected.length} selected</span>
            ) : (
              selected.map((s) => (
                <span key={s} className="max-w-28 truncate rounded-md bg-surface-3 px-1.5 text-xs">
                  {s}
                </span>
              ))
            )}
          </>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} className={cn(menuPanel, "w-64 p-0")}>
          <Command>
            {options.length > 6 && (
              <Command.Input placeholder={`Filter ${title.toLowerCase()}…`} className="h-10 w-full border-b border-line bg-transparent px-3 text-sm outline-none placeholder:text-ink-3" />
            )}
            <Command.List className="max-h-72 overflow-y-auto p-1">
              <Command.Empty className="py-6 text-center text-sm text-ink-3">No matches</Command.Empty>
              {options.map((o) => {
                const on = selected.includes(o.value);
                return (
                  <Command.Item
                    key={o.value}
                    value={o.value}
                    onSelect={() => toggle(o.value)}
                    className="flex h-9 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-sm text-ink outline-none select-none data-[selected=true]:bg-surface-3"
                  >
                    <span className={cn("grid size-4 place-items-center rounded-[5px] border", on ? "border-ink bg-ink text-bg" : "border-line-strong")}>
                      {on && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    {o.swatch}
                    <span className="truncate">{o.value}</span>
                    <span className="ml-auto font-mono text-xs text-ink-3 tabular-nums">{o.count}</span>
                  </Command.Item>
                );
              })}
            </Command.List>
            {selected.length > 0 && (
              <div className="border-t border-line p-1">
                <button onClick={() => onChange([])} className="h-9 w-full rounded-lg text-sm text-ink-2 hover:bg-surface-3 hover:text-ink">
                  Clear {title.toLowerCase()}
                </button>
              </div>
            )}
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
