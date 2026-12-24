/**
 * Numeric parser that preserves valid `0` values (avoids `Number(v) || fallback` bug).
 */
export function numOr(value: unknown, fallback: number, min = 0, max = 1e6): number {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/**
 * Encodes a JSON-serializable state object into a compact URL-safe base64url string.
 */
export function encodeState(obj: unknown): string {
  try {
    const json = JSON.stringify(obj);
    if (typeof window !== 'undefined') {
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
      }
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return Buffer.from(json, 'utf8').toString('base64url');
  } catch {
    return '';
  }
}

export function decodeState<T = unknown>(encoded: string | null): T | null {
  if (!encoded) return null;
  try {
    let json = '';
    if (typeof window !== 'undefined') {
      const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
      const bin = atob(b64 + pad);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      json = new TextDecoder().decode(bytes);
    } else {
      json = Buffer.from(encoded, 'base64url').toString('utf8');
    }
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function formatCompactCurrency(currency: string, val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 9950) return `${sign}${currency}${(abs / 1000).toFixed(0)}k`;
  if (abs >= 1000) return `${sign}${currency}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${currency}${Math.round(abs)}`;
}
