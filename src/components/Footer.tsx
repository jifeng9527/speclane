'use client';

import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';
import { useLocale } from '@/lib/i18n';

export function Footer() {
  const { locale } = useLocale();
  const isZh = locale === 'zh';

  return (
    <footer className="mt-16 border-t border-slate-800/80 bg-[#050810]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          {SITE_CONFIG.enableAffiliateLinks && <div className="mb-3 space-y-1 text-slate-300">
            <p>As an Amazon Associate I earn from qualifying purchases.</p>
            <p>{isZh ? '点击返佣链接将前往 Amazon.com。亚马逊可能使用 Cookie 归因购买。' : 'Paid links open Amazon.com. Amazon may use cookies to attribute purchases.'}
              {' '}<a className="underline" href="https://www.amazon.com/gp/help/customer/display.html?nodeId=468496">{isZh ? '亚马逊隐私声明' : 'Amazon Privacy Notice'}</a>
            </p>
          </div>}
          <p className="font-medium text-slate-400">
            {isZh
              ? `${SITE_CONFIG.name} · 纯浏览器端工程估算工具 · 无后端、无账号、无追踪 Cookie。`
              : `${SITE_CONFIG.name} · Client-side engineering estimators · No backend, no accounts, no analytics cookies.`}
          </p>
          <p>
            {isZh
              ? '显示带宽基于 VESA CVT-RB v2、DP 1.4/2.1 链路上限及启用 DSC 时约 2.4% FEC 开销；Homelab 估算采用连续分段 80 PLUS 曲线、OpenZFS slop 上限及 Peukert 铅酸 UPS 续航模型。购买前请核对显示器 OSD/固件规格，并用计量插座实测功耗。'
              : 'Display math uses VESA CVT-RB v2, DP 1.4/2.1 link caps, and ~2.4% FEC with DSC. Homelab estimates use piecewise-linear 80 PLUS curves, OpenZFS slop caps, and Peukert-adjusted VRLA runtime. Always confirm monitor OSD/firmware specs and measure actual wall draw with a smart plug.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 sm:max-w-sm">
          <Link href="/custom-calculators" className="font-semibold text-cyan-300">
            {isZh ? '免费嵌入工具 · 付费定制' : 'Free widget · Custom calculators'}
          </Link>
          <Link href="/thunderbolt-bandwidth" className="hover:text-cyan-300">
            {isZh ? '雷电/USB4 工具' : 'TB/USB4 Tool'}
          </Link>
          <Link href="/homelab-power-tco" className="hover:text-emerald-300">
            {isZh ? 'Homelab 工具' : 'Homelab Tool'}
          </Link>
          <span className="font-mono text-slate-600">
            {isZh ? '数据 ' : 'Data '}
            {SITE_CONFIG.lastDataUpdated}
          </span>
        </div>
      </div>
    </footer>
  );
}
