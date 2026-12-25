import { toast } from "sonner";
import { useScheduleDelete } from "@/lib/queries";
import type { Employee } from "@/lib/types";

/** Delete with a real undo: nothing is sent to the server until the toast closes. */
export function useDeletePeople() {
  const { schedule, undo, undoMs } = useScheduleDelete();

  return (people: Employee[]) => {
    if (people.length === 0) return;
    const ids = people.map((p) => p.employeeID);
    const label = people.length === 1 ? people[0].name : `${people.length} people`;
    schedule(ids, (failed) => toast.error("Couldn't delete", { description: `${failed.length} record(s) were restored.` }));
    toast(`Deleted ${label}`, {
      description: "You can undo this for a few seconds.",
      duration: undoMs,
      action: {
        label: "Undo",
        onClick: () => {
          undo(ids);
          toast.success(`Restored ${label}`);
        },
      },
    });
  };
}
