import type { Metadata } from 'next';
import { CostAnswer } from '@/components/QuickAnswer';
import { compareHomelabRigs } from '@/lib/homelab/engine';
import { ELECTRICITY_MAP } from '@/lib/homelab/data';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { HomelabCalculator } from '@/components/homelab/HomelabCalculator';
import { HOMELAB_PRESET_MAP, HOMELAB_PRESETS } from '@/lib/homelab/presets';
import { JsonLd } from '@/components/JsonLd';
import { ChinesePresetNote, LocalizedText } from '@/components/LocalizedText';
import { SITE_CONFIG } from '@/config/site';

export function generateStaticParams() {
  return HOMELAB_PRESETS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const preset = HOMELAB_PRESET_MAP[slug];
  if (!preset) return {};
  return {
    title: preset.title,
    description: preset.description,
    alternates: { canonical: `/homelab-power-tco/${preset.slug}` },
    openGraph: {
      title: preset.title,
      description: preset.description,
      url: `/homelab-power-tco/${preset.slug}`,
      images: [{ url: '/og-card.png', width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: preset.title,
      description: preset.description,
      images: ['/og-card.png'],
    },
  };
}

export default async function HomelabPresetPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const preset = HOMELAB_PRESET_MAP[slug];
  if (!preset) notFound();
  const power = ELECTRICITY_MAP[preset.electricityPresetId];

  return (
    <div className="space-y-6">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: preset.title,
          applicationCategory: 'UtilityApplication',
          operatingSystem: 'Any',
          url: `${SITE_CONFIG.baseUrl}/homelab-power-tco/${preset.slug}`,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        }}
      />

      <div className="space-y-2">
        <Link
          href="/homelab-power-tco"
          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />{' '}
          <LocalizedText en="All Homelab comparisons" zh="返回全部 Homelab 对比" />
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
            {preset.tag}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{preset.title}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">{preset.description}</p>
        <ChinesePresetNote />
      </div>

      <Suspense fallback={<CostAnswer cmp={compareHomelabRigs(preset.rigA, preset.rigB, power.rate, power.currency)} rate={power.rate} currency={power.currency} />}>
        <HomelabCalculator
          key={preset.slug}
          initialElectricityPresetId={preset.electricityPresetId}
          initialRigA={preset.rigA}
          initialRigB={preset.rigB}
        />
      </Suspense>

      <section className="panel space-y-4 p-5">
        <h2 className="text-sm font-semibold text-white">
          <LocalizedText en="Engineering Notes & Spec References" zh="工程笔记与规格参考" />
        </h2>
        <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
          {preset.engineeringNotes.map((note, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-emerald-500">›</span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
        <div className="border-t border-slate-800/80 pt-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <LocalizedText en="References" zh="参考资料" />
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            {preset.references.join(' · ')}
          </p>
        </div>
      </section>
    </div>
  );
}
