import { configured, parseParams, searchProducts, type Env } from '../src/server/products.js';

/** GET /api/products?q=conceptId|search+terms&q=…&min=20&max=60&country=PK — live listings, cached at the edge for an hour. */
export async function GET(request: Request): Promise<Response> {
  const env = process.env as Env;
  const on = configured(env);
  if (!on.ebay && !on.etsy) return json({ configured: on, results: {}, error: 'not_configured' }, 503, 'no-store');
  const p = parseParams(new URL(request.url));
  if (typeof p === 'string') return json({ error: p }, 400, 'no-store');
  const out = await searchProducts(p, env);
  const empty = !Object.keys(out.results).length && out.errors.length;
  return json(out, empty ? 502 : 200, empty ? 'no-store' : 'public, s-maxage=3600, stale-while-revalidate=86400');
}

const json = (body: unknown, status: number, cache: string) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });
