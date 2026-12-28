import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calculator, Cpu, MonitorPlay, Share2, Zap } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { THUNDERBOLT_PRESETS } from '@/lib/thunderbolt/presets';
import { HOMELAB_PRESETS } from '@/lib/homelab/presets';
import { JsonLd } from '@/components/JsonLd';
import { LocalizedText } from '@/components/LocalizedText';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: {
    title: `${SITE_CONFIG.name} — Hardware Bandwidth & Power Calculators`,
    description: SITE_CONFIG.tagline,
    url: '/',
    images: [{ url: '/og-card.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.name} — Hardware Bandwidth & Power Calculators`,
    description: SITE_CONFIG.tagline,
    images: ['/og-card.png'],
  },
};

export default function HomePage() {
  const topTb = THUNDERBOLT_PRESETS.slice(0, 6);
  const topHl = HOMELAB_PRESETS.slice(0, 6);

  return (
    <div className="space-y-12">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_CONFIG.name,
          url: SITE_CONFIG.baseUrl,
          description: SITE_CONFIG.tagline,
        }}
      />

      {/* Restrained Engineering Hero */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-7 sm:p-10">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-300">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              <LocalizedText
                en="Static Client-Side Estimators · No Accounts · Zero Commercial Links"
                zh="纯浏览器端静态估算 · 无需登录 · 零商业推广链接"
              />
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            <LocalizedText
              en="Hardware sizing calculators with documented assumptions."
              zh="透明、可查公式的硬件规格与功耗计算器。"
            />
          </h1>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            <LocalizedText
              en="Two browser-only tools for checking multi-monitor dock bandwidth limits (CVT-RB v2, DP 1.4 FEC + DSC, macOS MST & 2-tunnel caps) and estimating homelab/NAS electricity costs (continuous 80 PLUS curves, HDD cold spin-up surges, OpenZFS 128 GiB slop cap, and Peukert UPS runtime)."
              zh="两个纯前端计算器：一个用于核算雷电/USB4 扩展坞多屏带宽上限（CVT-RB v2、DP 1.4 FEC + DSC、macOS MST 与双隧道限制）；另一个用于估算 Homelab/NAS 三年电费与电源峰值（连续 80 PLUS 曲线、机械盘冷启动峰值、OpenZFS 128 GiB slop 上限与 Peukert UPS 续航）。"
            />
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/thunderbolt-bandwidth"
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              <MonitorPlay className="h-4 w-4" />
              <LocalizedText en="TB / USB4 Bandwidth" zh="雷电 / USB4 带宽计算" />
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/homelab-power-tco"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
            >
              <Zap className="h-4 w-4" />
              <LocalizedText en="Homelab Power & TCO" zh="Homelab 功耗与电费" />
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Two Calculators */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="panel flex flex-col justify-between p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
                <MonitorPlay className="h-4 w-4" />
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {THUNDERBOLT_PRESETS.length} <LocalizedText en="scenarios" zh="个预设场景" />
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                <LocalizedText
                  en="Thunderbolt 4/5 & USB4 Multi-Monitor Bandwidth"
                  zh="雷电 4/5 & USB4 多屏带宽计算器"
                />
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                <LocalizedText
                  en="Calculates VESA CVT-RB v2 pixel clocks, HBR2 / HBR3+FEC / UHBR20 tunnel limits, on-demand DSC compression, Apple Silicon clamshell display caps, macOS MST mirroring, and per-chip single-cable caps (M1–M4 vs M5 Pro/Max)."
                  zh="计算 VESA CVT-RB v2 像素时钟、HBR2 / HBR3+FEC / UHBR20 隧道上限、按需 DSC 压缩、Apple Silicon 合盖外接屏数量、macOS MST 镜像陷阱，以及按芯片区分的单线屏数上限（M1–M4 vs M5 Pro/Max）。"
                />
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3 font-mono text-xs">
              <div>
                <div className="text-slate-500">4K@60 8b</div>
                <div className="mt-0.5 font-semibold text-cyan-300">12.54G</div>
              </div>
              <div>
                <div className="text-slate-500">HBR3+FEC</div>
                <div className="mt-0.5 font-semibold text-amber-300">25.30G</div>
              </div>
              <div>
                <div className="text-slate-500">UHBR20</div>
                <div className="mt-0.5 font-semibold text-emerald-300">77.37G</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {topTb.map((p) => (
                <Link
                  key={p.slug}
                  href={`/thunderbolt-bandwidth/${p.slug}`}
                  className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
                >
                  {p.shortTitle}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-5 border-t border-slate-800/80 pt-4">
            <Link
              href="/thunderbolt-bandwidth"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 hover:text-cyan-200"
            >
              <LocalizedText en="Open Thunderbolt Calculator" zh="打开雷电多屏计算器" /> <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="panel flex flex-col justify-between p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <Zap className="h-4 w-4" />
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {HOMELAB_PRESETS.length} <LocalizedText en="scenarios" zh="个对比场景" />
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                <LocalizedText
                  en="Homelab / NAS Power, Spin-Up Peak & 3-Year TCO"
                  zh="Homelab / NAS 功耗、冷启动峰值与 3 年 TCO"
                />
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                <LocalizedText
                  en="Models continuous 80 PLUS curves, separate Mini-PC + DAS power bricks, HDD spindown hours/day, HBA C-state block penalties (+12W), staggered vs simultaneous spin-up, OpenZFS 128 GiB slop cap, and 36-month FX-scaled break-even curves."
                  zh="模拟连续 80 PLUS 效率曲线、迷你主机与独立硬盘柜分体电源、硬盘每日休眠时间、HBA 阻断休眠功耗惩罚（+12W）、错峰 vs 同时冷启动、OpenZFS 128 GiB slop 上限，以及 36 个月按汇率换算的回本曲线。"
                />
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3 font-mono text-xs">
              <div>
                <div className="text-slate-500">HDD Start</div>
                <div className="mt-0.5 font-semibold text-amber-300">20W+4W</div>
              </div>
              <div>
                <div className="text-slate-500">ZFS Slop Cap</div>
                <div className="mt-0.5 font-semibold text-cyan-300">128 GiB</div>
              </div>
              <div>
                <div className="text-slate-500">UPS Model</div>
                <div className="mt-0.5 font-semibold text-emerald-300">Peukert 1.15</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {topHl.map((p) => (
                <Link
                  key={p.slug}
                  href={`/homelab-power-tco/${p.slug}`}
                  className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-200"
                >
                  {p.shortTitle}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-5 border-t border-slate-800/80 pt-4">
            <Link
              href="/homelab-power-tco"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 hover:text-emerald-200"
            >
              <LocalizedText en="Open Homelab Calculator" zh="打开 Homelab 功耗计算器" /> <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Methodology Strip */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-4">
          <Calculator className="h-4 w-4 text-cyan-400" />
          <h3 className="mt-2 text-sm font-semibold text-slate-100">
            <LocalizedText en="Expandable Formula Traces" zh="可展开的公式推导" />
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            <LocalizedText
              en="Every result includes a line-by-line calculation trace so intermediate pixel clocks, efficiency points, and slop deductions can be audited directly."
              zh="每条结果都附带逐行计算明细，中间的像素时钟、电源效率点位和 slop 预留扣减都可以直接核对。"
            />
          </p>
        </div>
        <div className="panel p-4">
          <Share2 className="h-4 w-4 text-cyan-400" />
          <h3 className="mt-2 text-sm font-semibold text-slate-100">
            <LocalizedText en="Compact URL State" zh="精简链接分享" />
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            <LocalizedText
              en="Edits sync into a compact base64url query parameter so exact setups survive copy-paste into forum threads or GitHub discussions."
              zh="你的每次修改都会实时同步到 URL 参数里，直接复制链接发帖就能还原完全相同的配置。"
            />
          </p>
        </div>
        <div className="panel p-4">
          <Cpu className="h-4 w-4 text-cyan-400" />
          <h3 className="mt-2 text-sm font-semibold text-slate-100">
            <LocalizedText en="Known Limitations Listed" zh="明确标注已知局限" />
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            <LocalizedText
              en="Both tools document where real hardware diverges (monitor EDID blanking, BIOS C-states, battery aging, and firmware DSC quirks)."
              zh="两个工具都清楚写明了与真实硬件可能存在误差的地方（EDID 消隐、BIOS 节能状态、电池老化、固件 DSC 差异）。"
            />
          </p>
        </div>
      </section>
      <a href="/custom-calculators" className="panel block p-5 text-sm font-semibold text-cyan-300 hover:border-cyan-500">
        <LocalizedText en="Writing a hardware review? Embed a free power cost calculator or request a branded version →" zh="在写硬件评测？免费嵌入电费计算器，或咨询品牌定制 →" />
      </a>
    </div>
  );
}
