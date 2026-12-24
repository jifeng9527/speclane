'use client';

import { useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

interface CopyShareButtonProps {
  queryParams: Record<string, string>;
  basePath: string;
}

export function CopyShareButton({ queryParams, basePath }: CopyShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const { locale } = useLocale();
  const isZh = locale === 'zh';

  async function handleCopy() {
    const url = new URL(basePath, window.location.origin);
    for (const [k, v] of Object.entries(queryParams)) {
      url.searchParams.set(k, v);
    }
    const text = url.toString();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-200"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-emerald-300">{isZh ? '已复制链接！' : 'Link Copied!'}</span>
        </>
      ) : (
        <>
          <Link2 className="h-3.5 w-3.5" />
          <span>{isZh ? '复制配置分享链接' : 'Copy Shareable Build Link'}</span>
        </>
      )}
    </button>
  );
}
