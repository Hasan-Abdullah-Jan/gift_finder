import { INTERESTS } from '../data/gifts';
import type { HolidayKey, MonthDay, Person, Pronoun, Relation, Vibe } from '../types';
import { MONTHS, nextOf } from './dates';

/**
 * Turns "My wife Sara, 25, loves flowers and cute things, birthday 27 Dec, budget Rs 10k"
 * into a profile draft. Fully local, no AI call: predictable and instant.
 */
export interface Draft { patch: Partial<Person>; understood: string[] }

const REL: [RegExp, Relation, Pronoun?][] = [
  [/\b(wife|girlfriend|fianc[eé]e|begum)\b/, 'partner', 'she'], [/\b(husband|boyfriend|fianc[eé]|miyan)\b/, 'partner', 'he'],
  [/\b(partner|spouse|other half)\b/, 'partner'],
  [/\b(mom|mum|mother|mama|ammi|amma|maa|mommy)\b/, 'mother', 'she'], [/\b(dad|father|abbu|abba|papa|baba|daddy)\b/, 'father', 'he'],
  [/\b(grandma|grandmother|nani|dadi|granny)\b/, 'grandparent', 'she'], [/\b(grandpa|grandfather|nana|dada)\b/, 'grandparent', 'he'],
  [/\b(sister|sis|baji|apa)\b/, 'sibling', 'she'], [/\b(brother|bro|bhai)\b/, 'sibling', 'he'],
  [/\b(daughter)\b/, 'child', 'she'], [/\b(son)\b/, 'child', 'he'], [/\b(kid|child)\b/, 'child'],
  [/\b(aunt|aunty|auntie|khala|phuppo|mami|chachi)\b/, 'relative', 'she'], [/\b(uncle|chacha|mamu|mamoo|khalu)\b/, 'relative', 'he'],
  [/\b(cousin|niece|nephew|in-law)\b/, 'relative'],
  [/\b(boss|manager|mentor|ceo)\b/, 'boss'], [/\b(colleague|coworker|co-worker|teammate)\b/, 'colleague'], [/\b(client|customer)\b/, 'client'],
  [/\b(best friend|bestie|bff|friend|buddy|mate)\b/, 'friend'],
];

const SYN: Record<string, string[]> = {
  fragrance: ['perfume', 'fragrance', 'scent', 'attar', 'oud', 'cologne'], flowers: ['flower', 'roses', 'bouquet', 'tulip'],
  jewelry: ['jewel', 'jewelry', 'jewellery', 'necklace', 'earring', 'ring', 'bracelet', 'gold'], fashion: ['fashion', 'clothes', 'dress', 'style', 'outfit', 'shoes', 'bags'],
  beauty: ['makeup', 'skincare', 'beauty', 'lipstick'], wellness: ['spa', 'wellness', 'self-care', 'selfcare', 'relax', 'meditation'],
  books: ['book', 'reading', 'reader', 'novel', 'kindle'], writing: ['writing', 'journal', 'poetry', 'poems'], stationery: ['stationery', 'pens', 'notebook'],
  art: ['art', 'paint', 'drawing', 'sketch'], crafts: ['craft', 'diy', 'knit', 'sew', 'lego'], photography: ['photo', 'photography', 'camera'],
  music: ['music', 'song', 'sing', 'guitar', 'piano', 'concert'], movies: ['movie', 'film', 'netflix', 'series', 'drama'],
  gaming: ['gaming', 'games', 'gamer', 'playstation', 'xbox', 'nintendo'], tech: ['tech', 'gadget', 'phone', 'computer', 'laptop'],
  fitness: ['gym', 'fitness', 'workout', 'running', 'yoga'], sports: ['sport'], cricket: ['cricket'], football: ['football', 'soccer'],
  outdoors: ['hiking', 'outdoor', 'nature', 'camping', 'trek'], travel: ['travel', 'trip', 'travelling'],
  cooking: ['cook'], baking: ['bake', 'baking', 'baker'], coffee: ['coffee'], tea: ['tea', 'chai'], sweets: ['sweets', 'mithai', 'dessert', 'candy'],
  chocolate: ['chocolate'], food: ['food', 'foodie', 'eating out', 'restaurants'], plants: ['plant', 'garden'], home: ['home decor', 'decor', 'interior', 'candles'],
  cute: ['cute', 'kawaii', 'plush', 'plushie', 'teddy', 'teddies', 'squishy', 'squishies', 'soft toy'], watches: ['watch'], cars: ['car', 'driving'], pets: ['pet', 'dog', 'cat', 'puppy'],
  spirituality: ['namaz', 'prayer', 'religious', 'islamic', 'quran', 'spiritual'], learning: ['learning', 'courses', 'learn'],
  business: ['business', 'entrepreneur', 'startup', 'work'], history: ['history'],
};

const VIBE_WORDS: [RegExp, Vibe][] = [
  [/\bromantic\b/, 'romantic'], [/\b(playful|fun|funny|silly|goofy)\b/, 'playful'], [/\b(elegant|classy|graceful|sophisticated)\b/, 'elegant'],
  [/\b(sentimental|emotional|sensitive|soft-hearted)\b/, 'sentimental'], [/\b(practical|useful|no-nonsense)\b/, 'practical'],
  [/\b(adventurous|outgoing|explorer)\b/, 'adventurous'], [/\b(cozy|cosy|homebody|introvert)\b/, 'cozy'], [/\b(luxur\w*|premium|fancy|designer)\b/, 'luxurious'],
  [/\b(creative|artsy|artistic)\b/, 'creative'], [/\b(minimalist|minimal|simple)\b/, 'minimalist'], [/\b(traditional|religious|old-school|classic)\b/, 'traditional'],
];

const CITIES = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Hyderabad', 'Sialkot', 'Dubai', 'Abu Dhabi',
  'Sharjah', 'Riyadh', 'Jeddah', 'Doha', 'London', 'Manchester', 'Birmingham', 'New York', 'Toronto', 'Sydney', 'Delhi', 'Mumbai', 'Bangalore'];

const MON = MONTHS.map((m) => m.slice(0, 3).toLowerCase());
const STOPNAMES = new Set(['My', 'Our', 'She', 'He', 'They', 'Her', 'His', 'Their', 'Birthday', 'Budget', 'Eid', 'Rs', 'And', 'The', 'Loves', 'Likes', 'I', 'We', 'Valentine', 'Christmas', 'Diwali', 'PKR', 'Mother', 'Father']);

function findDate(s: string, after: RegExp, today: Date): MonthDay | undefined {
  const m = s.match(new RegExp(after.source + String.raw`[^.;\n]{0,24}?(?:(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s+)?([a-z]{3,9})|([a-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?)(?:,?\s*(\d{4}))?`, 'i'));
  if (m) {
    const day = Number(m[1] ?? m[4]), mon = MON.indexOf((m[2] ?? m[3]).slice(0, 3).toLowerCase());
    if (mon >= 0 && day >= 1 && day <= 31) return { m: mon + 1, d: day, y: m[5] ? Number(m[5]) : undefined };
  }
  const rel = s.match(new RegExp(after.source + String.raw`[^.;\n]{0,12}?\b(today|tomorrow|next week|in (\d+) (day|week)s?)`, 'i'));
  if (rel) {
    const days = rel[1].toLowerCase() === 'today' ? 0 : rel[1].toLowerCase() === 'tomorrow' ? 1 : rel[1].toLowerCase() === 'next week' ? 7 : Number(rel[2]) * (rel[3].toLowerCase() === 'week' ? 7 : 1);
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    return { m: d.getMonth() + 1, d: d.getDate() };
  }
}

const num = (raw: string, k?: string) => Number(raw.replace(/,/g, '')) * (k ? 1000 : 1);

export function describe(text: string, today = new Date()): Draft {
  const s = ` ${text.trim()} `;
  const low = s.toLowerCase();
  const patch: Partial<Person> = {};
  const understood: string[] = [];

  for (const [re, rel, pro] of REL) {
    const m = low.match(re);
    if (m) {
      patch.relation = rel; if (pro) patch.pronoun = pro;
      understood.push(`👤 ${m[1][0].toUpperCase()}${m[1].slice(1)}`);
      // "my wife Sara" → Sara
      const after = s.slice((m.index ?? 0) + m[0].length).match(/^[\s,]*(?:is\s+|named\s+|called\s+)?([A-Z][a-zA-Z'-]+(?:\s[A-Z][a-zA-Z'-]+)?)/);
      if (after && !STOPNAMES.has(after[1].split(' ')[0])) patch.name = after[1];
      break;
    }
  }
  if (!patch.pronoun) {
    if (/\b(she|her)\b/.test(low)) patch.pronoun = 'she'; else if (/\b(he|him|his)\b/.test(low)) patch.pronoun = 'he';
  }
  if (!patch.name) {
    const named = s.match(/\b(?:named|called|name is|this is)\s+([A-Z][a-zA-Z'-]+)/) ?? s.match(/^\s*([A-Z][a-zA-Z'-]+)\b(?!\s+(?:is|loves|likes))?/);
    if (named && !STOPNAMES.has(named[1])) patch.name = named[1];
  }
  if (patch.name) understood.unshift(`✏️ ${patch.name}`);

  const bday = findDate(s, /\b(?:birthday|bday|b-day|born)\b/, today);
  if (bday) patch.birthday = bday;
  const anniv = findDate(s, /\b(?:anniversary|married|wedding)\b/, today);
  if (anniv) patch.anniversary = anniv;
  const noDates = low.replace(/\b\d{1,2}(?:st|nd|rd|th)?\s*(?:of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g, ' ')
    .replace(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}/g, ' ');
  const age = noDates.match(/\b(?:is|she's|he's|they're|turning|turns|aged?)\s+(\d{1,2})\b|,\s*(\d{1,2})\s*(?:,|years|yo\b|y\/o)|\b(\d{1,2})\s*(?:years old|yrs old|yo\b|y\/o)/);
  if (age) {
    const a = Number(age[1] ?? age[2] ?? age[3]);
    const turning = /turning|turns/.test(age[0]);
    if (a > 0 && a < 110) {
      if (patch.birthday && !patch.birthday.y) patch.birthday.y = nextOf(patch.birthday, today).getFullYear() - (turning ? a : a + 1);
      understood.push(`🎈 ${turning ? 'Turning' : 'Age'} ${a}`);
    }
  }
  if (patch.birthday) understood.push(`🎂 ${patch.birthday.d} ${MONTHS[patch.birthday.m - 1]}`);
  if (patch.anniversary) understood.push(`💍 ${patch.anniversary.d} ${MONTHS[patch.anniversary.m - 1]}`);

  // Budget: "budget 10k", "Rs 5,000-10,000", "under $50", "around 8000"
  const range = low.match(/(?:rs\.?|pkr|\$|£|€|aed|usd|inr|₹)?\s?(\d[\d,]*)(k)?\s*(?:-|–|to)\s*(?:rs\.?|pkr|\$|£|€|aed|₹)?\s?(\d[\d,]*)(k)?/);
  const single = low.match(/(?:budget|under|upto|up to|around|about|max|spend)\D{0,12}?(\d[\d,]*)\s*(k)?\b/) ?? low.match(/(?:rs\.?|pkr|\$|£|€|aed|₹)\s?(\d[\d,]*)\s*(k)?\b/);
  if (range && /budget|rs|pkr|\$|£|€|aed|spend|₹/.test(low) && num(range[3], range[4]) >= 10) {
    patch.budget = { min: num(range[1], range[2] ?? range[4]), max: num(range[3], range[4]) };
  } else if (single) {
    const max = num(single[1], single[2]);
    if (max >= 5) patch.budget = { min: Math.round(max * 0.4), max };
  }
  if (patch.budget) understood.push(`💰 Up to ${patch.budget.max.toLocaleString()}`);

  // Things to avoid: "hates mugs", "no chocolate", "doesn't like perfume", "allergic to nuts"
  const avoid: string[] = [];
  for (const m of low.matchAll(/\b(?:hates?|dislikes?|doesn'?t like|does not like|don'?t like|not into|allergic to|avoid|no)\s+([a-z][a-z -]{2,24}?)(?=[,.;!]| and | but |$)/g)) {
    const t = m[1].trim().replace(/^(any|the|a)\s+/, '');
    if (t && !['surprises', 'idea'].includes(t)) avoid.push(t);
  }
  const avoidText = avoid.join(' ');

  // Wishes: "wants a new watch", "mentioned wanting an air fryer", "wishes for a trip"
  const whispers = [...s.matchAll(/\b(?:wants?|wanted|wanting|wishes for|wish(?:es)? (?:she|he|they) had|has been eyeing|mentioned|dreams? of|needs?)\s+([^.;!\n]{3,60})/gi)]
    .map((m) => m[0].trim().replace(/^(?:mentioned\s+)?(?:wanting|wants?|wanted)\s+/i, 'wants ').replace(/[,\s]+(?:and|but)\s+(?:loves|likes|her|his|their|birthday|budget).*$/i, '').replace(/[,\s]+$/, ''));
  if (whispers.length) {
    patch.whispers = whispers.map((t, i) => ({ id: `w${Date.now()}${i}`, text: t[0].toUpperCase() + t.slice(1), at: today.toISOString().slice(0, 10) }));
    understood.push(...whispers.map((w) => `💭 “${w}”`));
  }

  const word = (w: string) => new RegExp(`\\b${w}(s|es|ing)?\\b`, 'i');
  const interests = Object.entries(SYN).filter(([, ws]) => ws.some((w) => word(w).test(low) && !word(w).test(avoidText))).map(([k]) => k);
  if (interests.length) { patch.interests = interests; understood.push(...interests.map((i) => INTERESTS[i])); }
  if (avoid.length) { patch.avoid = avoid; understood.push(...avoid.map((a) => `✕ ${a}`)); }

  const vibes = VIBE_WORDS.filter(([re]) => re.test(low)).map(([, v]) => v);
  if (vibes.length) { patch.vibes = vibes; understood.push(...vibes.map((v) => `✨ ${v[0].toUpperCase()}${v.slice(1)}`)); }

  const likes: Person['likes'] = {};
  if (/\b(loves?|likes?|enjoys?) surprises\b/.test(low)) likes.surprises = true;
  if (/\b(hates?|doesn'?t like|dislikes?) surprises\b/.test(low)) likes.surprises = false;
  if (/\b(personali[sz]ed|custom|engraved|monogram)/.test(low)) likes.personalized = true;
  if (/\bexperiences?\b/.test(low)) likes.experiences = true;
  if (/\bpractical\b/.test(low)) likes.practical = true;
  if (/\b(emotional|sentimental|thoughtful)\b/.test(low)) likes.practical = false;
  if (Object.keys(likes).length) patch.likes = likes;

  const holidays: HolidayKey[] = [];
  if (/\beid\b/.test(low)) holidays.push('eid-fitr', 'eid-adha');
  if (/\bchristmas|xmas\b/.test(low)) holidays.push('christmas');
  if (/\bdiwali\b/.test(low)) holidays.push('diwali');
  if (/\bvalentine/.test(low)) holidays.push('valentines');
  if (/\bnew year\b/.test(low)) holidays.push('new-year');
  if (holidays.length) { patch.holidays = holidays; understood.push(`📅 ${holidays.length === 2 && holidays[0] === 'eid-fitr' ? 'Both Eids' : holidays.join(', ')}`); }

  const city = CITIES.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(s)) ?? s.match(/\blives in ([A-Z][a-zA-Z]+)/)?.[1];
  if (city) { patch.city = city; understood.push(`📍 ${city}`); }

  if (/\b(every|each) month|monthly\b/.test(low)) patch.cadence = 30;
  return { patch, understood };
}

/** Fold a draft into an existing profile without losing what's already there. */
export function applyDraft(p: Person, d: Partial<Person>): Person {
  const uniq = <T,>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];
  return {
    ...p,
    ...Object.fromEntries(Object.entries(d).filter(([k]) => ['name', 'relation', 'pronoun', 'birthday', 'anniversary', 'budget', 'city', 'cadence'].includes(k))),
    name: d.name ?? p.name,
    interests: uniq(p.interests, d.interests), vibes: uniq(p.vibes, d.vibes), avoid: uniq(p.avoid, d.avoid), holidays: uniq(p.holidays, d.holidays),
    likes: { ...p.likes, ...d.likes },
    whispers: [...(d.whispers ?? []).filter((w) => !p.whispers.some((x) => x.text === w.text)), ...p.whispers],
  };
}
