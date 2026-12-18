/**
 * Live products from real marketplaces. Runs on the server only: API keys never reach the browser.
 * Every product returned is an active listing with its real photo, real price and a direct link to buy it.
 */

export interface Product {
  id: string;
  source: 'ebay' | 'etsy';
  title: string;
  image: string;
  price: number;
  currency: string;
  url: string;
  merchant: string;
  /** e.g. "99.6% positive · 12,400 ratings" */
  rating?: string;
  shipping?: string;
  conceptId: string;
}

export interface Env {
  EBAY_CLIENT_ID?: string;
  EBAY_CLIENT_SECRET?: string;
  /** eBay Partner Network campaign id: links become affiliate links that earn commission. */
  EBAY_CAMPAIGN_ID?: string;
  ETSY_API_KEY?: string;
  ETSY_SHARED_SECRET?: string;
}

export interface Query { conceptId: string; q: string }
export interface Params { queries: Query[]; min: number; max: number; country: string; per: number }

type Fetch = typeof fetch;

const COUNTRIES = new Set(['PK', 'AE', 'GB', 'US', 'IN', 'SA', 'CA', 'AU']);
/** Marketplace and its currency for each shopper country. eBay US ships worldwide. */
const EBAY_MARKET: Record<string, { id: string; cur: string; usd: number }> = {
  GB: { id: 'EBAY_GB', cur: 'GBP', usd: 0.79 }, AU: { id: 'EBAY_AU', cur: 'AUD', usd: 1.52 }, CA: { id: 'EBAY_CA', cur: 'CAD', usd: 1.37 },
};
const SHADY = /\b(replica|fake|knock-?off|dupe|inspired by|unbranded copy|aaa quality|1:1)\b/i;

export function parseParams(url: URL): Params | string {
  const queries = url.searchParams.getAll('q').slice(0, 12).map((s) => {
    const i = s.indexOf('|');
    return { conceptId: s.slice(0, i), q: s.slice(i + 1).trim().slice(0, 80) };
  }).filter((x) => /^[a-z0-9-]{2,40}$/.test(x.conceptId) && x.q.length >= 2);
  const min = Number(url.searchParams.get('min') ?? 0), max = Number(url.searchParams.get('max'));
  const country = (url.searchParams.get('country') ?? 'US').toUpperCase();
  const per = Math.min(6, Math.max(1, Number(url.searchParams.get('per') ?? 3)));
  if (!queries.length) return 'Add at least one q=conceptId|search terms';
  if (!(max > 0) || !(min >= 0) || min > max || max > 100000) return 'min and max must be a USD price range';
  return { queries, min, max, country: COUNTRIES.has(country) ? country : 'US', per };
}

// ——— eBay (Browse API) ———

let ebayToken: { value: string; until: number } | undefined;

async function ebayAuth(env: Env, f: Fetch): Promise<string> {
  if (ebayToken && ebayToken.until > Date.now() + 60_000) return ebayToken.value;
  const res = await f('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${env.EBAY_CLIENT_ID}:${env.EBAY_CLIENT_SECRET}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
  });
  if (!res.ok) throw new Error(`eBay auth ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  ebayToken = { value: j.access_token, until: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

interface EbayItem {
  itemId: string; title: string; image?: { imageUrl: string }; thumbnailImages?: { imageUrl: string }[];
  price?: { value: string; currency: string }; itemWebUrl: string; itemAffiliateWebUrl?: string;
  seller?: { username: string; feedbackPercentage?: string; feedbackScore?: number };
  shippingOptions?: { shippingCost?: { value: string; currency: string }; shippingCostType?: string }[];
}

export function fromEbay(items: EbayItem[], conceptId: string): Product[] {
  return items.flatMap((it) => {
    const image = it.image?.imageUrl ?? it.thumbnailImages?.[0]?.imageUrl;
    const price = Number(it.price?.value);
    const pct = Number(it.seller?.feedbackPercentage ?? 0), score = it.seller?.feedbackScore ?? 0;
    // Only well-reviewed sellers, real photos and a real price.
    if (!image || !(price > 0) || !it.itemWebUrl || pct < 98 || score < 50 || SHADY.test(it.title)) return [];
    const ship = it.shippingOptions?.[0]?.shippingCost;
    return [{
      id: `ebay:${it.itemId}`, source: 'ebay' as const, title: it.title, image: image.replace(/s-l\d+\./, 's-l500.'),
      price, currency: it.price!.currency, url: it.itemAffiliateWebUrl ?? it.itemWebUrl, merchant: it.seller!.username,
      rating: `${pct}% positive · ${score.toLocaleString('en-US')} ratings`,
      shipping: ship ? (Number(ship.value) === 0 ? 'Free delivery' : `Delivery ${ship.currency} ${Number(ship.value).toFixed(2)}`) : undefined,
      conceptId,
    }];
  });
}

async function ebaySearch(q: Query, p: Params, env: Env, f: Fetch): Promise<Product[]> {
  const token = await ebayAuth(env, f);
  const m = EBAY_MARKET[p.country] ?? { id: 'EBAY_US', cur: 'USD', usd: 1 };
  const lo = Math.floor(p.min * m.usd), hi = Math.ceil(p.max * m.usd);
  const filter = [`price:[${lo}..${hi}]`, `priceCurrency:${m.cur}`, 'conditions:{NEW}', 'buyingOptions:{FIXED_PRICE}', `deliveryCountry:${p.country}`].join(',');
  const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(q.q)}&limit=20&filter=${encodeURIComponent(filter)}`;
  const ctx = [`contextualLocation=${encodeURIComponent(`country=${p.country}`)}`, env.EBAY_CAMPAIGN_ID && `affiliateCampaignId=${env.EBAY_CAMPAIGN_ID}`].filter(Boolean).join(',');
  const res = await f(url, { headers: { Authorization: `Bearer ${token}`, 'X-EBAY-C-MARKETPLACE-ID': m.id, 'X-EBAY-C-ENDUSERCTX': ctx } });
  if (!res.ok) throw new Error(`eBay search ${res.status}`);
  const j = (await res.json()) as { itemSummaries?: EbayItem[] };
  return fromEbay(j.itemSummaries ?? [], q.conceptId).slice(0, p.per);
}

// ——— Etsy (Open API v3) ———

interface EtsyListing {
  listing_id: number; title: string; url: string; state?: string; shop_id: number; num_favorers?: number;
  price: { amount: number; divisor: number; currency_code: string };
  images?: { url_570xN?: string; url_fullxfull?: string }[];
  shop?: { shop_name: string; review_average?: number | null; review_count?: number | null };
}

const decodeEntities = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

export function fromEtsy(items: EtsyListing[], conceptId: string): Product[] {
  return items.flatMap((l) => {
    const image = l.images?.[0]?.url_570xN ?? l.images?.[0]?.url_fullxfull;
    const price = l.price.amount / l.price.divisor;
    const stars = l.shop?.review_average ?? undefined, reviews = l.shop?.review_count ?? 0;
    if (!image || !(price > 0) || (l.state && l.state !== 'active') || (reviews >= 5 && (stars ?? 5) < 4.3)) return [];
    return [{
      id: `etsy:${l.listing_id}`, source: 'etsy' as const, title: decodeEntities(l.title), image, price, currency: l.price.currency_code,
      url: l.url.split('?')[0], merchant: l.shop?.shop_name ?? 'Etsy shop',
      rating: stars && reviews ? `★ ${stars.toFixed(1)} · ${reviews.toLocaleString('en-US')} shop reviews` : undefined, conceptId,
    }];
  });
}

async function etsyFetch(path: string, env: Env, f: Fetch) {
  const keys = env.ETSY_SHARED_SECRET ? [`${env.ETSY_API_KEY}:${env.ETSY_SHARED_SECRET}`, env.ETSY_API_KEY!] : [env.ETSY_API_KEY!];
  let last = 0;
  for (const key of keys) {
    const res = await f(`https://openapi.etsy.com/v3/application${path}`, { headers: { 'x-api-key': key } });
    if (res.ok) return res.json();
    last = res.status;
    if (res.status !== 401 && res.status !== 403) break;
  }
  throw new Error(`Etsy ${last}`);
}

async function etsySearch(q: Query, p: Params, env: Env, f: Fetch): Promise<Product[]> {
  const found = (await etsyFetch(`/listings/active?keywords=${encodeURIComponent(q.q)}&limit=12&sort_on=score&min_price=${Math.floor(p.min)}&max_price=${Math.ceil(p.max)}`, env, f)) as { results?: EtsyListing[] };
  const ids = (found.results ?? []).map((l) => l.listing_id).slice(0, 12);
  if (!ids.length) return [];
  const full = (await etsyFetch(`/listings/batch?listing_ids=${ids.join(',')}&includes=Images,Shop`, env, f)) as { results?: EtsyListing[] };
  const order = new Map(ids.map((id, i) => [id, i]));
  const sorted = (full.results ?? []).sort((a, b) => (order.get(a.listing_id) ?? 0) - (order.get(b.listing_id) ?? 0));
  return fromEtsy(sorted, q.conceptId).slice(0, p.per);
}

// ——— Search both, a few at a time ———

export const configured = (env: Env) => ({ ebay: !!(env.EBAY_CLIENT_ID && env.EBAY_CLIENT_SECRET), etsy: !!env.ETSY_API_KEY });

async function pool<T>(tasks: (() => Promise<T>)[], n: number): Promise<T[]> {
  const out: T[] = new Array(tasks.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, async () => { while (i < tasks.length) { const k = i++; out[k] = await tasks[k](); } }));
  return out;
}

export async function searchProducts(p: Params, env: Env, f: Fetch = fetch) {
  const on = configured(env);
  const errors = new Set<string>();
  const safe = (fn: () => Promise<Product[]>) => async () => { try { return await fn(); } catch (e) { errors.add((e as Error).message); return []; } };
  const tasks = p.queries.flatMap((q) => [
    ...(on.etsy ? [safe(() => etsySearch(q, p, env, f))] : []),
    ...(on.ebay ? [safe(() => ebaySearch(q, p, env, f))] : []),
  ]);
  const lists = await pool(tasks, 4);
  const results: Record<string, Product[]> = {};
  const seen = new Set<string>();
  for (const list of lists) for (const prod of list) {
    // Interleave sources per idea and drop duplicates across ideas.
    if (seen.has(prod.id)) continue;
    seen.add(prod.id);
    (results[prod.conceptId] ??= []).push(prod);
  }
  return { configured: on, results, errors: [...errors] };
}
