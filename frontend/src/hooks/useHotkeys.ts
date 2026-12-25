import { useEffect, useRef } from "react";

type Handler = (e: KeyboardEvent) => void;

/**
 * Bindings look like "mod+k", "?", "/", "n" or a two-key sequence "g p".
 * Plain keys are ignored while the user is typing in a field.
 */
export function useHotkeys(bindings: Record<string, Handler>, enabled = true) {
  const ref = useRef(bindings);
  ref.current = bindings;

  useEffect(() => {
    if (!enabled) return;
    let prefix: string | null = null;
    let prefixTimer: ReturnType<typeof setTimeout> | undefined;

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      const key = e.key.toLowerCase();
      const mod = e.metaKey || e.ctrlKey;

      for (const [combo, handler] of Object.entries(ref.current)) {
        if (combo.startsWith("mod+")) {
          if (mod && key === combo.slice(4)) {
            e.preventDefault();
            handler(e);
            return;
          }
          continue;
        }
        if (typing || mod || e.altKey) continue;
        const parts = combo.split(" ");
        if (parts.length === 2) {
          if (prefix === parts[0] && key === parts[1]) {
            e.preventDefault();
            prefix = null;
            handler(e);
            return;
          }
        } else if (key === combo || e.key === combo) {
          if (prefix) continue;
          e.preventDefault();
          handler(e);
          return;
        }
      }
      if (!typing && !mod && Object.keys(ref.current).some((c) => c.split(" ").length === 2 && c.startsWith(key + " "))) {
        prefix = key;
        clearTimeout(prefixTimer);
        prefixTimer = setTimeout(() => (prefix = null), 900);
      } else {
        prefix = null;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(prefixTimer);
    };
  }, [enabled]);
}
