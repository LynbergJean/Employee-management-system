import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Kbd, modKey } from "@/components/ui/kbd";

const GROUPS: { title: string; items: [string[], string][] }[] = [
  {
    title: "Anywhere",
    items: [
      [[modKey, "K"], "Search people, pages and actions"],
      [["?"], "Show this list"],
      [["N"], "Add a new person (needs Add)"],
      [["G", "O"], "Go to Overview"],
      [["G", "P"], "Go to People"],
      [["G", "R"], "Go to Reports"],
      [["G", "A"], "Go to Team (needs Manage logins)"],
      [["G", "S"], "Go to Profile"],
      [["["], "Collapse or expand the sidebar"],
    ],
  },
  {
    title: "People",
    items: [
      [["/"], "Focus search"],
      [["J"], "Next row"],
      [["K"], "Previous row"],
      [["↵"], "Open the focused person"],
      [["X"], "Select the focused row"],
      [["Esc"], "Clear selection or close a panel"],
    ],
  },
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Keyboard shortcuts" description="EMS is built to be driven from the keyboard." className="max-w-2xl">
        <div className="grid gap-8 sm:grid-cols-2">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="mb-2 text-[11px] font-semibold tracking-wider text-ink-3 uppercase">{g.title}</p>
              <ul className="divide-y divide-line">
                {g.items.map(([keys, label]) => (
                  <li key={label} className="flex items-center justify-between gap-4 py-2.5 text-sm text-ink-2">
                    {label}
                    <span className="flex shrink-0 items-center gap-1">
                      {keys.map((k, i) => (
                        <span key={i} className="flex items-center gap-1">
                          {i > 0 && keys.length === 2 && keys[0] === "G" && <span className="text-[10px] text-ink-3">then</span>}
                          <Kbd>{k}</Kbd>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
