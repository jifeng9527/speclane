'use client';

import { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

interface MathTransparencyPanelProps {
  title?: string;
  lines: string[];
  formulaNote: string;
}

export function MathTransparencyPanel({
  title,
  lines,
  formulaNote,
}: MathTransparencyPanelProps) {
  const [open, setOpen] = useState(false);
  const { locale } = useLocale();
  const resolvedTitle =
    title ?? (locale === 'zh' ? '展开计算过程与工程公式' : 'Show Math & Engineering Formulas');

  return (
    <div className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300 transition hover:bg-slate-800/40"
      >
        <span className="flex items-center gap-2">
          <Calculator className="h-3.5 w-3.5 text-cyan-400" />
          {title}
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
      </button>
      {open && (
        <div className="space-y-3 border-t border-slate-800 bg-slate-950/70 p-4">
          <p className="text-xs leading-relaxed text-slate-400">{formulaNote}</p>
          <div className="space-y-1.5 rounded-lg border border-slate-800 bg-[#050810] p-3 font-mono text-xs text-slate-300">
            {lines.map((line, i) => (
              <div key={i} className="leading-relaxed">
                <span className="mr-2 text-slate-600">{String(i + 1).padStart(2, '0')}</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
