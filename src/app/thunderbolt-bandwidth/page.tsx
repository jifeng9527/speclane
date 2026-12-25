import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ThunderboltCalculator } from '@/components/thunderbolt/ThunderboltCalculator';
import { JsonLd } from '@/components/JsonLd';
import { LocalizedText } from '@/components/LocalizedText';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Thunderbolt 4/5 & USB4 Multi-Monitor Bandwidth Calculator',
  description:
    'Estimate CVT-RB v2 display streams, HBR2/HBR3+FEC/UHBR20 tunnel caps, on-demand DSC compression, macOS MST mirroring, and per-chip Apple Silicon single-cable caps (M1–M4 vs M5 Pro/Max) on TB4/TB5 docks.',
  alternates: { canonical: '/thunderbolt-bandwidth' },
  openGraph: {
    title: 'Thunderbolt 4/5 & USB4 Multi-Monitor Bandwidth Calculator',
    description:
      'Estimate CVT-RB v2 display streams, HBR2/HBR3+FEC/UHBR20 tunnel caps, on-demand DSC compression, and macOS MST mirroring.',
    url: '/thunderbolt-bandwidth',
    images: [{ url: '/og-card.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Thunderbolt 4/5 & USB4 Multi-Monitor Bandwidth Calculator',
    description:
      'Estimate CVT-RB v2 display streams, HBR2/HBR3+FEC/UHBR20 tunnel caps, on-demand DSC compression, and macOS MST mirroring.',
    images: ['/og-card.png'],
  },
};

export default function ThunderboltBandwidthPage() {
  return (
    <div className="space-y-6">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'SpecLane Thunderbolt 4/5 & USB4 Bandwidth Calculator',
          applicationCategory: 'UtilityApplication',
          operatingSystem: 'Any',
          url: `${SITE_CONFIG.baseUrl}/thunderbolt-bandwidth`,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        }}
      />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          <LocalizedText
            en="Thunderbolt 4/5 & USB4 Multi-Monitor Bandwidth Calculator"
            zh="雷电 4/5 & USB4 多屏带宽计算器"
          />
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          <LocalizedText
            en="Client-side estimator for VESA CVT-RB v2 pixel clocks, DP 1.4 FEC (~2.4%) overhead with DSC, TB5 Bandwidth Boost, Apple Silicon clamshell display limits, and macOS MST traps."
            zh="纯前端估算工具：算清 VESA CVT-RB v2 像素时钟、开启 DSC 时的 DP 1.4 FEC（约 2.4%）开销、TB5 带宽增强模式、Apple Silicon 合盖屏数上限与 macOS MST 镜像陷阱。"
          />
        </p>
      </div>
      <Suspense fallback={<div className="panel p-8 text-center text-sm text-slate-400">Loading calculator...</div>}>
        <ThunderboltCalculator />
      </Suspense>
    </div>
  );
}
