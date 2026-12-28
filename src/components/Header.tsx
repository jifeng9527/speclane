'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cpu, MonitorPlay, Zap } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { useLocale } from '@/lib/i18n';

export function Header() {
  const pathname = usePathname();
  const { locale, setLocale } = useLocale();
  const isZh = locale === 'zh';
  const isTb = pathname?.startsWith('/thunderbolt-bandwidth');
  const isHl = pathname?.startsWith('/homelab-power-tco');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b14]/85 backdrop-blur-md">
      <div className="mx-auto flex min-h-14 flex-wrap py-1 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-slate-100 transition hover:text-cyan-300">
          <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
            <Cpu className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold tracking-tight">{SITE_CONFIG.name}</span>
            <span className="hidden rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
              v1.0
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link className="rounded-lg px-1 py-2 text-xs font-medium text-violet-300 sm:px-3 sm:text-sm" href="/llm-vram-calculator">{isZh ? '显存' : 'VRAM'}</Link>
          <Link
            href="/thunderbolt-bandwidth"
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
              isTb
                ? 'border border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
            }`}
          >
            <MonitorPlay className="hidden sm:block h-3.5 w-3.5" />
            <span>{isZh ? '雷电' : 'TB'}<span className="hidden sm:inline"> / USB4</span></span>
            <span className="hidden md:inline">{isZh ? '带宽' : 'Bandwidth'}</span>
          </Link>
          <Link
            href="/homelab-power-tco"
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
              isHl
                ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
            }`}
          >
            <Zap className="hidden sm:block h-3.5 w-3.5" />
            <span className="sm:hidden">NAS</span><span className="hidden sm:inline">Homelab</span>
            <span className="hidden md:inline">{isZh ? '功耗与 TCO' : 'Power & TCO'}</span>
          </Link>

          <div
            role="group"
            aria-label="Toggle language"
            className="ml-1 flex shrink-0 items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5 text-[11px] font-medium"
          >
            <button
              type="button"
              onClick={() => setLocale('en')}
              aria-pressed={!isZh}
              className={`rounded-md px-2 py-1 transition ${
                !isZh ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale('zh')}
              aria-pressed={isZh}
              className={`rounded-md px-2 py-1 transition ${
                isZh ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              中文
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
