import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-xs tracking-[0.14em] text-ink-3 uppercase">Error 404</p>
      <h1 className="display mt-4 text-[72px] text-ink">
        Not in the <em className="text-accent">directory.</em>
      </h1>
      <p className="mt-4 max-w-md text-ink-2">This page doesn't exist, or it moved.</p>
      <Button variant="primary" className="mt-8" asChild>
        <Link to="/">Back to Overview</Link>
      </Button>
    </div>
  );
}
