import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HomelabCalculator } from '@/components/homelab/HomelabCalculator';
import { JsonLd } from '@/components/JsonLd';
import { LocalizedText } from '@/components/LocalizedText';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Homelab & NAS Power, 12V Spin-Up Peak & 3-Year TCO Calculator',
  description:
    'Compare 3-year hardware and electricity cost with continuous 80 PLUS curves, separate DAS brick modeling, HDD spindown, C-state penalties, OpenZFS 128 GiB slop cap, and Peukert UPS runtime.',
  alternates: { canonical: '/homelab-power-tco' },
  openGraph: {
    title: 'Homelab & NAS Power, 12V Spin-Up Peak & 3-Year TCO Calculator',
    description:
      'Compare 3-year hardware and electricity cost with continuous 80 PLUS curves, HDD spindown, OpenZFS 128 GiB slop cap, and Peukert UPS runtime.',
    url: '/homelab-power-tco',
    images: [{ url: '/og-card.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Homelab & NAS Power, 12V Spin-Up Peak & 3-Year TCO Calculator',
    description:
      'Compare 3-year hardware and electricity cost with continuous 80 PLUS curves, HDD spindown, OpenZFS 128 GiB slop cap, and Peukert UPS runtime.',
    images: ['/og-card.png'],
  },
};

export default function HomelabPowerTcoPage() {
  return (
    <div className="space-y-6">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'SpecLane Homelab & NAS Power & 3-Year TCO Calculator',
          applicationCategory: 'UtilityApplication',
          operatingSystem: 'Any',
          url: `${SITE_CONFIG.baseUrl}/homelab-power-tco`,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        }}
      />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          <LocalizedText
            en="Homelab & NAS Power, Spin-Up Peak & 3-Year TCO Calculator"
            zh="Homelab / NAS 功耗、冷启动峰值与 3 年总成本计算器"
          />
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          <LocalizedText
            en="Compare used rack servers against low-idle mini-PCs and DIY NAS builds using continuous 80 PLUS efficiency curves, HDD spindown, HBA C-state penalties, OpenZFS 128 GiB slop cap, and FX-scaled regional power rates."
            zh="对比二手洋垃圾服务器与低待机迷你主机 / DIY NAS 的三年总花费：内置连续 80 PLUS 效率曲线、硬盘休眠、HBA 阻断休眠惩罚、OpenZFS 128 GiB slop 上限与各国电价汇率换算。"
          />
        </p>
      </div>
      <Suspense fallback={<div className="panel p-8 text-center text-sm text-slate-400">Loading calculator...</div>}>
        <HomelabCalculator />
      </Suspense>
    </div>
  );
}
