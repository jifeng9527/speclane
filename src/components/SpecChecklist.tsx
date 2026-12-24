import { CheckSquare } from 'lucide-react';

export interface SpecChecklistItem {
  id: string;
  category: string;
  requirement: string;
  why: string;
  examples: string;
}

interface SpecChecklistProps {
  title: string;
  subtitle: string;
  items: SpecChecklistItem[];
}

export function SpecChecklist({ title, subtitle, items }: SpecChecklistProps) {
  if (!items.length) return null;

  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-slate-800/80 px-4 py-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
          <CheckSquare className="h-3.5 w-3.5 text-cyan-400" />
          {title}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-3.5"
          >
            <div>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                {item.category}
              </span>
              <h4 className="mt-2 text-sm font-semibold text-slate-100">{item.requirement}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.why}</p>
            </div>
            <p className="mt-3 border-t border-slate-800/70 pt-2 font-mono text-[11px] text-slate-500">
              {item.examples}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
