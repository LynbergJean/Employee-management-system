import { createContext, useContext } from "react";

export interface AppActions {
  openPalette: () => void;
  openShortcuts: () => void;
  openNewPerson: () => void;
}

export const AppActionsContext = createContext<AppActions | null>(null);

export function useAppActions() {
  const ctx = useContext(AppActionsContext);
  if (!ctx) throw new Error("useAppActions must be used inside <AppShell>");
  return ctx;
}
