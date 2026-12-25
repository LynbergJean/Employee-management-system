import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "system";
type Resolved = "light" | "dark";

interface ThemeContextValue {
  preference: ThemePreference;
  theme: Resolved;
  setPreference: (p: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function resolve(p: ThemePreference): Resolved {
  if (p === "system") return media().matches ? "dark" : "light";
  return p;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem("theme");
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
  });
  const [theme, setTheme] = useState<Resolved>(() => resolve(preference));

  useEffect(() => {
    const apply = () => setTheme(resolve(preference));
    apply();
    localStorage.setItem("theme", preference);
    if (preference !== "system") return;
    const m = media();
    m.addEventListener("change", apply);
    return () => m.removeEventListener("change", apply);
  }, [preference]);

  useEffect(() => {
    const root = document.documentElement;
    // Suppress transitions for one frame so the swap is instant, not smeared.
    root.classList.add("[&_*]:!transition-none");
    root.setAttribute("data-theme", theme);
    const id = requestAnimationFrame(() => root.classList.remove("[&_*]:!transition-none"));
    return () => cancelAnimationFrame(id);
  }, [theme]);

  const toggleTheme = useCallback(() => setPref(theme === "dark" ? "light" : "dark"), [theme]);

  return (
    <ThemeContext.Provider value={{ preference, theme, setPreference: setPref, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
