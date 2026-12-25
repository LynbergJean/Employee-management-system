import { useEffect, useRef } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { Logo } from "./Logo";

/** Animated dot field: a slow wave rolls across a grid; a few dots light up in the accent. */
function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let w = 0, h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const gap = 22;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const time = t / 1000;
      for (let x = gap / 2; x < w; x += gap) {
        for (let y = gap / 2; y < h; y += gap) {
          const d = Math.hypot(x - w * 0.7, y - h * 0.35);
          const wave = Math.sin(d / 60 - time * 1.1) * 0.5 + 0.5;
          const r = 0.6 + wave * 1.5;
          const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const lit = seed - Math.floor(seed) > 0.985 && wave > 0.75;
          ctx.beginPath();
          ctx.arc(x, y, lit ? r + 0.8 : r, 0, Math.PI * 2);
          ctx.fillStyle = lit ? "rgba(255,106,51,0.95)" : `rgba(242,239,230,${0.08 + wave * 0.22})`;
          ctx.fill();
        }
      }
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 size-full" aria-hidden />;
}

export function AuthLayout({ children, quote }: { children: React.ReactNode; quote: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[#0e0e0c] p-12 text-[#f2efe6] lg:flex lg:flex-col">
        <DotField />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_35%,transparent_0%,#0e0e0c_75%)]" aria-hidden />
        <div className="relative flex items-center gap-2.5">
          <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
            <rect width="32" height="32" rx="8" fill="#f2efe6" />
            <path d="M21 8H10v16h11M10 16h7" fill="none" stroke="#0e0e0c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="21.5" cy="16" r="2.5" fill="#ff6a33" />
          </svg>
          <span className="display text-[26px]">EMS</span>
          <span className="ml-1 border-l border-[#3a3934] pl-3 text-[13px] text-[#b3afa3]">Employee Management System</span>
        </div>
        <div className="relative mt-auto max-w-xl">
          <h1 className="display text-[64px] leading-[0.95] xl:text-[80px]">{quote}</h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[#b3afa3]">
            The Employee Management System for teams who'd rather be doing the work. Every person, department and change, in one place.
          </p>
          <div className="mt-10 flex items-center gap-6 font-mono text-[11px] tracking-[0.14em] text-[#7d7a70] uppercase">
            <span>FastAPI</span>
            <span className="size-1 rounded-full bg-[#ff6a33]" />
            <span>MongoDB</span>
            <span className="size-1 rounded-full bg-[#ff6a33]" />
            <span>React</span>
          </div>
        </div>
      </div>

      <div className="relative flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Logo className="lg:invisible" />
          <button onClick={toggleTheme} className="grid size-9 place-items-center rounded-[10px] text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-center text-xs text-ink-3">© {new Date().getFullYear()} EMS · Employee Management System</p>
      </div>
    </div>
  );
}
