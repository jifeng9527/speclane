'use client';

import { useState } from 'react';
import { useLocale } from '@/lib/i18n';

export function Widget({ embed }: { embed: string }) {
  const zh = useLocale().locale === 'zh';
  const [copied, setCopied] = useState(false);
  const code = '<iframe src="' + embed + '" title="Electricity cost calculator" width="100%" height="340" style="border:0" loading="lazy"></iframe>';
  return <div className="space-y-3">
    <iframe className="w-full rounded-2xl" height="340" title="Electricity cost calculator" src={embed} />
    <label className="block text-sm text-slate-300" htmlFor="embed-code">{zh ? '免费嵌入 · 复制到网页 HTML' : 'Free embed · paste into your page HTML'}</label>
    <textarea id="embed-code" readOnly onFocus={e => e.target.select()} value={code}
      className="h-28 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-300" />
    <button className="rounded-lg border border-cyan-500/50 px-4 py-2 text-sm text-cyan-200" onClick={async () => {
      try { await navigator.clipboard.writeText(code); setCopied(true); }
      catch { document.getElementById('embed-code')?.focus(); }
    }}>{copied ? (zh ? '已复制' : 'Copied') : (zh ? '复制嵌入代码' : 'Copy embed code')}</button>
  </div>;
}
