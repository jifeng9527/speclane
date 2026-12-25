export const SITE_CONFIG = {
  name: 'SpecLane',
  tagline:
    'Client-side hardware calculators for Thunderbolt/USB4 multi-monitor docks and homelab power TCO.',
  baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://speclane.pages.dev',
  /**
   * Monetization flag kept false by default so zero affiliate links or
   * commercial product cards are bundled during community launch.
   */
  enableAffiliateLinks: false,
  lastDataUpdated: '2026-12-25',
} as const;
