'use client';

import { Info } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

interface AssumptionsPanelProps {
  title?: string;
  items: string[];
}

export function AssumptionsPanel({
  title,
  items,
}: AssumptionsPanelProps) {
  const { locale } = useLocale();
  const resolvedTitle =
    title ?? (locale === 'zh' ? '模型假设与已知局限' : 'Assumptions & Known Limitations');

  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-slate-800/80 px-4 py-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Info className="h-3.5 w-3.5 text-amber-400" />
          {resolvedTitle}
        </h3>
      </div>
      <ul className="space-y-2 p-4 text-xs leading-relaxed text-slate-400">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="font-mono text-slate-600">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
