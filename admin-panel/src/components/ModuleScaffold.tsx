import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export function ModuleScaffold({
  section,
  title,
  description,
  plannedItems,
}: {
  section: string;
  title: string;
  description: string;
  plannedItems: string[];
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-7 shadow-xs">
      <div className="inline-flex items-center gap-2 rounded-full border border-ochre/40 bg-ochre-soft px-3 py-1 text-[11px] font-semibold tracking-wider text-ink uppercase">
        <Sparkles className="h-3.5 w-3.5 text-crimson" />
        <span>{section} · Ready for Next Build Step</span>
      </div>

      <h2 className="mt-4 font-heading text-2xl font-bold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {plannedItems.map((item) => (
          <div
            key={item}
            className="rounded-xl border border-border bg-canvas/70 px-4 py-3 text-xs font-medium text-ink"
          >
            {item}
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-crimson hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
