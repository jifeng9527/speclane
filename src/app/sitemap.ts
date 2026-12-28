import { guides } from '@/lib/guides';
import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { THUNDERBOLT_PRESETS } from '@/lib/thunderbolt/presets';
import { HOMELAB_PRESETS } from '@/lib/homelab/presets';

import { models } from '@/lib/vram';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(SITE_CONFIG.lastDataUpdated);
  const base = SITE_CONFIG.baseUrl.replace(/\/$/, '');

  return [
    { url: `${base}/`, lastModified, changeFrequency: 'monthly', priority: 1.0 },
    { url: `${base}/thunderbolt-bandwidth`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/homelab-power-tco`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/custom-calculators`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/llm-vram-calculator`, priority: 0.9 },
    ...guides.map(g => ({ url: `${base}/ai-hardware/${g.slug}`, priority: 0.8 })),
    ...models.map(m => ({ url: `${base}/llm-vram-calculator/${m.slug}`, priority: 0.8 })),
    ...THUNDERBOLT_PRESETS.map((p) => ({
      url: `${base}/thunderbolt-bandwidth/${p.slug}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...HOMELAB_PRESETS.map((p) => ({
      url: `${base}/homelab-power-tco/${p.slug}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
