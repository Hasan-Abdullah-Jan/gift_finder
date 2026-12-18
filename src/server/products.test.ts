import { describe, expect, it } from 'vitest';
import { fromEbay, fromEtsy, parseParams, searchProducts } from './products';

const ebayItem = (over: object = {}) => ({
  itemId: 'v1|1|0', title: 'Personalized Name Necklace 18K Gold Plated', image: { imageUrl: 'https://i.ebayimg.com/images/g/abc/s-l225.jpg' },
  price: { value: '24.99', currency: 'USD' }, itemWebUrl: 'https://www.ebay.com/itm/1', seller: { username: 'goldsmith', feedbackPercentage: '99.6', feedbackScore: 12400 },
  shippingOptions: [{ shippingCost: { value: '0.00', currency: 'USD' } }], ...over,
});
const etsyListing = (id: number, over: object = {}) => ({
  listing_id: id, title: 'Custom Name Necklace &amp; Gift Box', url: `https://www.etsy.com/listing/${id}/custom-name?ref=api`, state: 'active', shop_id: 9,
  price: { amount: 3450, divisor: 100, currency_code: 'USD' }, images: [{ url_570xN: `https://i.etsystatic.com/${id}.jpg` }],
  shop: { shop_name: 'MayaJewels', review_average: 4.9, review_count: 2310 }, ...over,
});

describe('product sources', () => {
  it('keeps only trustworthy eBay listings with real photos and prices', () => {
    const out = fromEbay([
      ebayItem(),
      ebayItem({ itemId: 'low', seller: { username: 'x', feedbackPercentage: '91.0', feedbackScore: 900 } }),
      ebayItem({ itemId: 'new-seller', seller: { username: 'y', feedbackPercentage: '100', feedbackScore: 3 } }),
      ebayItem({ itemId: 'nophoto', image: undefined }),
      ebayItem({ itemId: 'fake', title: 'Replica designer necklace' }),
    ] as never, 'name-pendant');
    expect(out.map((p) => p.id)).toEqual(['ebay:v1|1|0']);
    expect(out[0]).toMatchObject({ price: 24.99, currency: 'USD', url: 'https://www.ebay.com/itm/1', shipping: 'Free delivery', image: 'https://i.ebayimg.com/images/g/abc/s-l500.jpg' });
  });
  it('prefers affiliate links when eBay provides them', () => {
    expect(fromEbay([ebayItem({ itemAffiliateWebUrl: 'https://www.ebay.com/itm/1?mkcid=1' })] as never, 'x')[0].url).toContain('mkcid');
  });
  it('maps Etsy listings with real price, clean link and shop rating', () => {
    const [p] = fromEtsy([etsyListing(5)] as never, 'name-pendant');
    expect(p).toMatchObject({ id: 'etsy:5', price: 34.5, title: 'Custom Name Necklace & Gift Box', url: 'https://www.etsy.com/listing/5/custom-name', merchant: 'MayaJewels' });
    expect(p.rating).toContain('4.9');
    expect(fromEtsy([etsyListing(6, { shop: { shop_name: 'meh', review_average: 3.6, review_count: 40 } })] as never, 'x')).toEqual([]);
  });
  it('validates requests', () => {
    expect(parseParams(new URL('http://x/api/products?min=1&max=5'))).toMatch(/at least one/);
    expect(parseParams(new URL('http://x/api/products?q=a b|x&q=name-pendant|name%20necklace&min=10&max=60&country=pk'))).toEqual({
      queries: [{ conceptId: 'name-pendant', q: 'name necklace' }], min: 10, max: 60, country: 'PK', per: 3,
    });
  });
});

describe('searchProducts', () => {
  it('queries both shops inside the budget and ships-to country, and merges results', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const f = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      const body = url.includes('oauth2') ? { access_token: 'T', expires_in: 7200 }
        : url.includes('item_summary') ? { itemSummaries: [ebayItem()] }
        : url.includes('listings/active') ? { results: [{ listing_id: 5 }, { listing_id: 7 }] }
        : { results: [etsyListing(7), etsyListing(5)] };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const out = await searchProducts({ queries: [{ conceptId: 'name-pendant', q: 'name necklace' }], min: 10, max: 60, country: 'PK', per: 3 },
      { EBAY_CLIENT_ID: 'id', EBAY_CLIENT_SECRET: 's', ETSY_API_KEY: 'k' }, f);
    expect(out.results['name-pendant'].map((p) => p.id)).toEqual(['etsy:5', 'etsy:7', 'ebay:v1|1|0']);
    const ebay = calls.find((c) => c.url.includes('item_summary'))!;
    expect(decodeURIComponent(ebay.url)).toContain('price:[10..60],priceCurrency:USD,conditions:{NEW},buyingOptions:{FIXED_PRICE},deliveryCountry:PK');
    expect(calls.find((c) => c.url.includes('listings/active'))!.url).toContain('min_price=10&max_price=60');
    expect(out.errors).toEqual([]);
  });
  it('reports a failing shop without breaking the other', async () => {
    const f = (async (url: string) => url.includes('etsy')
      ? new Response('{}', { status: 500 })
      : new Response(JSON.stringify(url.includes('oauth2') ? { access_token: 'T', expires_in: 7200 } : { itemSummaries: [ebayItem()] }))) as typeof fetch;
    const out = await searchProducts({ queries: [{ conceptId: 'watch', q: 'watch' }], min: 1, max: 99, country: 'US', per: 3 },
      { EBAY_CLIENT_ID: 'id', EBAY_CLIENT_SECRET: 's', ETSY_API_KEY: 'k' }, f);
    expect(out.results.watch).toHaveLength(1);
    expect(out.errors).toEqual(['Etsy 500']);
  });
});
