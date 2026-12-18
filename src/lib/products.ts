import { useEffect, useState } from 'react';
import type { Concept } from '../data/gifts';
import type { Product } from '../server/products';
import type { Settings } from '../types';

export type { Product };

/** Only ideas that are actual things you can order online get live products (not a spa day or a local cake). */
export const isProduct = (c: Concept) => !c.experience && !c.local;

const COUNTRY: Record<Settings['region'], string> = { PK: 'PK', AE: 'AE', GB: 'GB', US: 'US', IN: 'IN', OTHER: 'US' };

export type LiveStatus = 'loading' | 'ready' | 'off' | 'error';

const cache = new Map<string, Promise<{ status: LiveStatus; results: Record<string, Product[]> }>>();

function load(url: string) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then(async (r) => {
      // No product API on this host (e.g. a plain static preview): fall back to ideas.
      if (!(r.headers.get('content-type') ?? '').includes('json')) return { status: 'off' as const, results: {} };
      const j = await r.json().catch(() => ({}));
      if (r.status === 503 && j.error === 'not_configured') return { status: 'off' as const, results: {} };
      if (!r.ok) throw new Error(String(r.status));
      return { status: 'ready' as const, results: j.results ?? {} };
    }).catch(() => { cache.delete(url); return { status: 'error' as const, results: {} }; }));
  }
  return cache.get(url)!;
}

/** Live listings for the given ideas, priced inside the budget (USD range). */
export function useLiveProducts(concepts: Concept[], usd: { min: number; max: number }, region: Settings['region']) {
  const qs = concepts.filter(isProduct).map((c) => `q=${encodeURIComponent(`${c.id}|${c.q ?? c.name}`)}`);
  const url = qs.length ? `/api/products?${qs.join('&')}&min=${Math.max(0, Math.floor(usd.min * 0.5))}&max=${Math.ceil(usd.max)}&country=${COUNTRY[region]}&per=3` : '';
  const [state, setState] = useState<{ url: string; status: LiveStatus; results: Record<string, Product[]> }>({ url: '', status: 'loading', results: {} });
  useEffect(() => {
    if (!url) return;
    let live = true;
    load(url).then((r) => { if (live) setState({ url, ...r }); });
    return () => { live = false; };
  }, [url]);
  if (!url) return { status: 'ready' as LiveStatus, results: {} as Record<string, Product[]> };
  return state.url === url ? state : { status: 'loading' as LiveStatus, results: {} as Record<string, Product[]> };
}

/** Alternate shops so the feed isn't all one marketplace: Etsy, eBay, Etsy… */
export function mix(list: Product[] = [], n = 2) {
  const a = list.filter((p) => p.source === 'etsy'), b = list.filter((p) => p.source === 'ebay');
  const out: Product[] = [];
  while (out.length < n && (a.length || b.length)) { const x = a.shift(); if (x) out.push(x); const y = b.shift(); if (y && out.length < n) out.push(y); }
  return out;
}

export const SOURCE_LABEL: Record<Product['source'], string> = { ebay: 'eBay', etsy: 'Etsy' };
