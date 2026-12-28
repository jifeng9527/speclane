// Build-time map of verified VRAM tiers to full US SiteStripe URLs.
// Never accept a link or tracking ID from user-controlled share parameters.
export function amazonLink(input?: string, tier?: string): string | null {
  if (!input || !tier || !/^\d+$/.test(tier)) return null;
  try {
    const link = JSON.parse(input)?.[tier];
    if (typeof link !== 'string') return null;
    const url = new URL(link);
    if (url.origin !== 'https://www.amazon.com' || url.username || url.password ||
        !/^\/(?:[a-z0-9-]+\/)?dp\/[a-z0-9]{10}(?:\/ref=[^/]*)?\/?$/i.test(url.pathname) ||
        url.searchParams.getAll('tag').length !== 1 ||
        !/^[a-z0-9_-]+-20$/i.test(url.searchParams.get('tag') ?? '')) return null;
    return link;
  } catch { return null; }
}
