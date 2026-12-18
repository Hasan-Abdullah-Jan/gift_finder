import { CATALOGUE, INTERESTS, VIBES, byId, type Concept } from '../data/gifts';
import type { GiftRecord, Person, Settings, Whisper } from '../types';
import type { Occasion } from './dates';
import { DAY } from './dates';
import { money, toUsd } from './money';

export interface Suggestion {
  concept: Concept;
  score: number;
  reasons: string[];
  warnings: string[];
  whisper?: Whisper;
}

export interface Ctx {
  occasion?: Occasion;
  budget: { min: number; max: number };
  currency: string;
  history: GiftRecord[];
  today: Date;
  /** Optional vibe filter chosen in the finder. */
  mood?: string;
}

const STOP = new Set(['that', 'this', 'with', 'from', 'have', 'wants', 'want', 'wanted', 'said', 'says', 'some', 'really', 'would', 'love', 'loves', 'like', 'likes', 'about', 'they', 'their', 'them', 'mentioned', 'new', 'nice', 'good', 'great', 'more', 'something', 'thing', 'things', 'very', 'been', 'into', 'were']);

export const words = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));

/** All the words a concept can be recognised by. */
const vocab = (c: Concept) =>
  new Set(words([c.name, c.q ?? '', c.cat, ...(c.keywords ?? []), ...c.interests].join(' ')));

const stem = (w: string) => w.replace(/(es|s)$/, '');
const hits = (text: string, v: Set<string>) => {
  const stems = new Set([...v].map(stem));
  return words(text).some((w) => stems.has(stem(w)));
};

const OCCASION_MOOD: Record<string, string[]> = {
  valentines: ['romantic'], anniversary: ['romantic', 'sentimental'], 'eid-fitr': ['traditional'], 'eid-adha': ['traditional'],
  diwali: ['traditional'], christmas: ['cozy'], 'mothers-day': ['sentimental'], 'fathers-day': ['practical', 'sentimental'],
};

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const label = (i: string) => (INTERESTS[i] ?? i).replace(/^\S+\s/, '').toLowerCase();
const first = (p: Person) => p.name.split(' ')[0];

export function recommend(p: Person, ctx: Ctx) {
  const given = new Set(ctx.history.filter((h) => h.personId === p.id && h.conceptId).map((h) => h.conceptId!));
  const mine = ctx.history.filter((h) => h.personId === p.id);
  const lovedCats = new Set(mine.filter((h) => h.reaction === 'loved').map((h) => h.conceptId && byId.get(h.conceptId)?.cat).filter(Boolean));
  const mehCats = new Set(mine.filter((h) => h.reaction === 'meh').map((h) => h.conceptId && byId.get(h.conceptId)?.cat).filter(Boolean));
  const recentCats = new Set(mine.filter((h) => ctx.today.getTime() - new Date(h.date).getTime() < 120 * DAY)
    .map((h) => h.conceptId && byId.get(h.conceptId)?.cat).filter(Boolean));
  const avoid = p.avoid.map((a) => a.toLowerCase().trim()).filter(Boolean);
  const whispers = p.whispers.filter((w) => !w.done);
  const bMin = toUsd(ctx.budget.min, ctx.currency), bMax = toUsd(ctx.budget.max, ctx.currency);
  const moods = ctx.occasion ? OCCASION_MOOD[ctx.occasion.kind] ?? [] : [];
  const name = first(p);
  let skippedGiven = 0;

  const out: Suggestion[] = [];
  for (const c of CATALOGUE) {
    if (!c.relations.includes(p.relation) || p.dismissed.includes(c.id)) continue;
    if (given.has(c.id)) { skippedGiven++; continue; }
    const v = vocab(c);
    if (avoid.some((a) => hits(a, v) || c.name.toLowerCase().includes(a))) continue;
    if (c.usd[0] > bMax * 1.15) continue; // never push people over budget
    if (ctx.mood && !c.vibes.includes(ctx.mood as never)) continue;

    let score = 0;
    const reasons: string[] = [], warnings: string[] = [];
    let whisper: Whisper | undefined;

    const w = whispers.find((x) => hits(x.text, v));
    if (w) { score += 10; whisper = w; reasons.push(`You noted: “${w.text}”`); }

    const ints = c.interests.filter((i) => p.interests.includes(i));
    if (ints.length) { score += 3 * ints.length + 1; reasons.push(`Matches ${name}’s love of ${list(ints.map(label))}`); }
    const vibes = c.vibes.filter((x) => p.vibes.includes(x));
    if (vibes.length) { score += 2 * vibes.length; reasons.push(`Suits ${p.pronoun === 'they' ? 'their' : p.pronoun === 'she' ? 'her' : 'his'} ${list(vibes.map((x) => VIBES[x].toLowerCase()))} side`); }

    if (p.likes.personalized && c.personal) { score += 3; reasons.push('Personalised — made just for them'); }
    if (p.likes.experiences && c.experience) { score += 3; reasons.push('An experience, not just a thing'); }
    if (p.likes.practical && c.vibes.includes('practical')) score += 2;
    if (p.likes.practical === false && c.vibes.includes('practical')) score -= 2;
    if (p.likes.surprises && (c.vibes.includes('playful') || c.cat === 'keepsake')) score += 1;

    if (ctx.occasion) {
      if (c.occasions?.includes(ctx.occasion.kind)) { score += 3; reasons.push(`A lovely fit for ${ctx.occasion.label}`); }
      const m = c.vibes.filter((x) => moods.includes(x));
      if (m.length) score += 2;
      if (c.lead && ctx.occasion.days < c.lead) { score -= 4; warnings.push(`Usually needs ~${c.lead} days — may not arrive in time`); }
    }

    if (c.usd[1] >= bMin && c.usd[0] <= bMax) { score += 3; reasons.push(`Fits your ${money(ctx.budget.min, ctx.currency)}–${money(ctx.budget.max, ctx.currency)} budget`); }
    else if (c.usd[1] < bMin) { score -= 2; reasons.push('Under budget — pair it with something special'); }
    else warnings.push('Top of your budget — choose a simpler version');

    if (lovedCats.has(c.cat)) { score += 2; reasons.push(`${name} loved a similar gift before`); }
    if (mehCats.has(c.cat)) score -= 3;
    if (recentCats.has(c.cat)) score -= 2;

    out.push({ concept: c, score, reasons, warnings, whisper });
  }

  out.sort((a, b) => b.score - a.score || a.concept.id.localeCompare(b.concept.id));
  return { suggestions: diversify(out), skippedGiven };
}

/** Keep the list varied: no more than two of a category until the rest are exhausted. */
function diversify(xs: Suggestion[]) {
  const count: Record<string, number> = {};
  const head: Suggestion[] = [], tail: Suggestion[] = [];
  for (const s of xs) ((count[s.concept.cat] = (count[s.concept.cat] ?? 0) + 1) <= 2 ? head : tail).push(s);
  return head.concat(tail);
}

/** Honest shopping: real search pages, never invented listings or prices. */
export function shopLinks(c: Concept, region: Settings['region'], city?: string) {
  const q = encodeURIComponent(`${c.q ?? c.name}${c.local && city ? ` ${city}` : ''}`);
  const google = { label: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}` };
  const local = { label: `Search${city ? ` in ${city}` : ' nearby'}`, url: `https://www.google.com/search?q=${q}` };
  const byRegion: Record<Settings['region'], { label: string; url: string }[]> = {
    PK: [{ label: 'Daraz', url: `https://www.daraz.pk/catalog/?q=${q}` }],
    AE: [{ label: 'Amazon.ae', url: `https://www.amazon.ae/s?k=${q}` }, { label: 'noon', url: `https://www.noon.com/uae-en/search/?q=${q}` }],
    GB: [{ label: 'Amazon UK', url: `https://www.amazon.co.uk/s?k=${q}` }, { label: 'Etsy', url: `https://www.etsy.com/search?q=${q}` }],
    US: [{ label: 'Amazon', url: `https://www.amazon.com/s?k=${q}` }, { label: 'Etsy', url: `https://www.etsy.com/search?q=${q}` }],
    IN: [{ label: 'Amazon.in', url: `https://www.amazon.in/s?k=${q}` }],
    OTHER: [{ label: 'Etsy', url: `https://www.etsy.com/search?q=${q}` }],
  };
  return c.local || c.experience ? [local, google] : [...byRegion[region], google];
}

/** Small extras that turn a gift into a moment, best first for each occasion. */
const ADDONS: Record<string, string[]> = {
  birthday: ['celebration-cake', 'bouquet', 'chocolates', 'cookie-box'],
  anniversary: ['bouquet', 'chocolates', 'celebration-cake'],
  valentines: ['bouquet', 'chocolates'],
  'eid-fitr': ['mithai', 'dates-hamper', 'bouquet'], 'eid-adha': ['mithai', 'dates-hamper', 'bouquet'], diwali: ['mithai', 'candle-trio'],
  'mothers-day': ['bouquet', 'chocolates'], 'fathers-day': ['chocolates', 'cookie-box'],
  christmas: ['cookie-box', 'chocolates', 'candle-trio'],
  generic: ['bouquet', 'chocolates', 'cookie-box', 'orchid'],
};

export interface Bundle { main: Suggestion; addon: Suggestion; usd: [number, number]; over: boolean }

/**
 * The top idea plus a small extra, kept within budget — e.g. "Name pendant + birthday cake + a handwritten note".
 * Built only from ideas that already passed this person's filters (relationship, avoid list, given before).
 */
export function bundle(list: Suggestion[], ctx: Pick<Ctx, 'budget' | 'currency' | 'occasion'>): Bundle | undefined {
  const max = toUsd(ctx.budget.max, ctx.currency);
  const order = ADDONS[ctx.occasion?.kind ?? 'generic'] ?? ADDONS.generic;
  for (const main of list.slice(0, 4)) {
    if (order.includes(main.concept.id) || main.concept.usd[0] > max * 0.85) continue;
    for (const id of order) {
      const addon = list.find((s) => s.concept.id === id);
      if (!addon || addon.concept.cat === main.concept.cat) continue;
      const lo = main.concept.usd[0] + addon.concept.usd[0];
      // Same small stretch the finder allows for single ideas.
      if (lo <= max * 1.15) return { main, addon, usd: [lo, Math.max(lo, Math.min(max, main.concept.usd[1] + addon.concept.usd[0]))], over: lo > max };
    }
  }
}
