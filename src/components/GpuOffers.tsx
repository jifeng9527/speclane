'use client';

import { gpuCatalog, gpuLink } from '@/lib/amazon';
import { SITE_CONFIG } from '@/config/site';
import { useLocale } from '@/lib/i18n';

export function GpuOffers({ sizes }: { sizes: number[] }) {
  const zh = useLocale().locale === 'zh';
  const cards = gpuCatalog.filter(g => sizes.includes(g.gb));
  if (!SITE_CONFIG.enableAffiliateLinks || !cards.length) return null;
  return <aside className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm">
    <h3 className="font-semibold text-white">{zh ? '按显存查看美国站显卡示例' : 'Compare GPU options by memory on Amazon US'}</h3>
    <p className="text-slate-200">As an Amazon Associate I earn from qualifying purchases.
      {zh && ' 通过下方链接购买符合条件的商品，我会获得佣金。'}</p>
    <div className="flex flex-wrap gap-2">
      {cards.map(g => {
        const url = gpuLink(g.gb);
        return url && <a key={g.gb} href={url} target="_blank" rel="sponsored nofollow noopener"
          className="rounded-lg border border-cyan-400/40 px-3 py-2 text-cyan-200 hover:bg-cyan-400/10">
          {g.name} · {g.gb} GB {g.gb >= 24 && g.gb !== 32 && (zh ? '工作站卡' : 'workstation')}
          <span className="block text-xs">Amazon.com · {zh ? '返佣链接' : 'Paid link'} ↗</span>
        </a>;
      })}
    </div>
    <p className="text-xs leading-relaxed text-slate-400">{zh
      ? '仅按容量列举，可能与对比型号不同。购买前请确认实际可用显存、软件支持、电源及机箱空间。'
      : 'Capacity examples may differ from the models compared. Check usable VRAM, software support, power and case clearance before buying.'}</p>
  </aside>;
}
