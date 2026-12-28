export const SITE_CONFIG = {
  name: 'SpecLane',
  tagline:
    'Estimate LLM VRAM, Thunderbolt multi-monitor bandwidth and NAS power costs in your browser.',
  baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://speclane.pages.dev',
  /**
   * Monetization flag kept false by default so zero affiliate links or
   * commercial product cards are bundled during community launch.
   */
  enableAffiliateLinks: process.env.NEXT_PUBLIC_ENABLE_AFFILIATES === 'true',
  /**
   * Optional cookieless Cloudflare Web Analytics beacon token.
   * Leave empty if automatic Web Analytics is enabled in Cloudflare Pages
   * to avoid double-counting pageviews.
   */
  cfWebAnalyticsToken: process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN?.trim() ?? '',
  lastDataUpdated: '2026-12-25',
} as const;
