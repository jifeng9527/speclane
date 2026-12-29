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

export const gpuCatalog = [
  { gb: 12, name: 'MSI RTX 3060 Ventus 2X', asin: 'B0H4X2M3NY' },
  { gb: 16, name: 'ASUS Dual RTX 5060 Ti', asin: 'B0F4DVKSZ4' },
  { gb: 24, name: 'PNY RTX A5500', asin: 'B09WDTY3ZK' },
  { gb: 32, name: 'MSI RTX 5090 Gaming Trio', asin: 'B0HRHVYVD1' },
  { gb: 48, name: 'PNY RTX 6000 Ada', asin: 'B0F5X1XQHS' },
] as const;

// Amazon Associates US simple text link format. Keep the destination independent of URL state.
export function gpuLink(gb: number) {
  const item = gpuCatalog.find(g => g.gb === gb);
  if (!item) return null;
  const href = 'https://www.amazon.com/dp/' + item.asin + '/ref=nosim?tag=speclane-20';
  return amazonLink(JSON.stringify({[gb]:href}), String(gb));
}

export function upgradeTier(needed: number, available: number) {
  return needed > available ? gpuCatalog.find(g => g.gb >= needed)?.gb : undefined;
}
