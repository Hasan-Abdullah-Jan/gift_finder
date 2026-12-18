import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../data/gifts';
import { samplePeople } from '../data/sample';
import type { Person } from '../types';
import { HOLIDAYS, nextOf, occasionsFor, stage } from './dates';
import { recommend, shopLinks } from './engine';
import { buildIcs } from './ics';
import { messages } from './messages';

const today = new Date(2026, 11, 18); // 18 Dec 2026
const person = (over: Partial<Person> = {}): Person => ({
  id: 'p1', name: 'Sara Khan', relation: 'partner', pronoun: 'she', holidays: [], custom: [], interests: [], vibes: [], avoid: [],
  likes: {}, budget: { min: 5000, max: 15000 }, cadence: 0, whispers: [], dismissed: [], createdAt: '2026-01-01', ...over,
});

describe('dates', () => {
  it('rolls a passed date into next year and keeps today', () => {
    expect(nextOf({ m: 12, d: 18 }, today)).toEqual(new Date(2026, 11, 18));
    expect(nextOf({ m: 3, d: 12 }, today)).toEqual(new Date(2027, 2, 12));
  });
  it('handles 29 February birthdays in non-leap years', () => {
    expect(nextOf({ m: 2, d: 29 }, today)).toEqual(new Date(2027, 1, 28));
  });
  it('computes moving holidays', () => {
    expect(HOLIDAYS['mothers-day'].on(2027)).toEqual(new Date(2027, 4, 9));
    expect(HOLIDAYS['fathers-day'].on(2027)).toEqual(new Date(2027, 5, 20));
  });
  it('lists occasions with age and countdown, soonest first', () => {
    const o = occasionsFor(person({ birthday: { m: 12, d: 27, y: 1999 }, holidays: ['valentines'] }), today);
    expect(o[0]).toMatchObject({ kind: 'birthday', days: 9, years: 27 });
    expect(o[1]).toMatchObject({ kind: 'valentines', days: 58 });
  });
  it('maps days to planning stages', () => {
    expect([40, 20, 10, 5, 1, 0].map((d) => stage(d).label)).toEqual(['On the horizon', 'Explore', 'Choose', 'Order now', 'Deliver', 'Today']);
  });
});

describe('recommendation engine', () => {
  const ctx = { budget: { min: 5000, max: 15000 }, currency: 'PKR', history: [], today };

  it('only suggests ideas suitable for the relationship and within budget', () => {
    const { suggestions } = recommend(person({ relation: 'colleague' }), ctx);
    expect(suggestions.length).toBeGreaterThan(5);
    for (const s of suggestions) {
      expect(s.concept.relations).toContain('colleague');
      expect(s.concept.usd[0] * 280).toBeLessThanOrEqual(15000 * 1.15);
    }
  });
  it('ranks matching interests and whispers to the top', () => {
    const p = person({ interests: ['jewelry'], whispers: [{ id: 'w', text: 'wants a new perfume', at: '2026-12-01' }] });
    const { suggestions } = recommend(p, ctx);
    expect(suggestions[0].concept.cat).toBe('fragrance');
    expect(suggestions[0].reasons[0]).toContain('perfume');
    expect(suggestions.slice(0, 6).some((s) => s.concept.cat === 'jewelry')).toBe(true);
  });
  it('never repeats a gift, a dismissed idea or anything on the avoid list', () => {
    const p = person({ dismissed: ['plush'], avoid: ['chocolate'] });
    const { suggestions, skippedGiven } = recommend(p, { ...ctx, history: [{ id: 'h', personId: 'p1', title: 'x', conceptId: 'bouquet', date: '2026-10-01' }] });
    const ids = suggestions.map((s) => s.concept.id);
    expect(ids).not.toContain('bouquet');
    expect(ids).not.toContain('plush');
    expect(ids).not.toContain('chocolates');
    expect(ids).not.toContain('flowers-chocolates');
    expect(skippedGiven).toBe(1);
  });
  it('warns when an idea needs more lead time than is left', () => {
    const p = person({ birthday: { m: 12, d: 20 }, interests: ['art'] });
    const occasion = occasionsFor(p, today)[0];
    const portrait = recommend(p, { ...ctx, occasion }).suggestions.find((s) => s.concept.id === 'custom-portrait');
    expect(portrait?.warnings[0]).toMatch(/may not arrive/);
  });
  it('keeps the top of the list varied', () => {
    const { suggestions } = recommend(person({ interests: ['jewelry', 'fashion'] }), ctx);
    const cats = suggestions.slice(0, 8).map((s) => s.concept.cat);
    for (const c of new Set(cats)) expect(cats.filter((x) => x === c).length).toBeLessThanOrEqual(2);
  });
  it('links to real shop searches, never invented listings', () => {
    const bouquet = CATALOGUE.find((c) => c.id === 'bouquet')!;
    const links = shopLinks(bouquet, 'PK', 'Karachi');
    expect(links[0].url).toContain('flower%20delivery%20Karachi');
    expect(shopLinks(CATALOGUE.find((c) => c.id === 'watch')!, 'PK')[0].url).toMatch(/^https:\/\/www\.daraz\.pk\/catalog\/\?q=/);
  });
});

describe('catalogue', () => {
  it('has unique ids and sane price ranges', () => {
    expect(new Set(CATALOGUE.map((c) => c.id)).size).toBe(CATALOGUE.length);
    for (const c of CATALOGUE) expect(c.usd[0]).toBeLessThanOrEqual(c.usd[1]);
  });
  it('every relationship gets plenty of ideas', () => {
    for (const r of ['partner', 'mother', 'father', 'sibling', 'child', 'grandparent', 'relative', 'friend', 'colleague', 'boss', 'client'])
      expect(CATALOGUE.filter((c) => c.relations.includes(r as never)).length).toBeGreaterThanOrEqual(15);
  });
});

describe('calendar & messages', () => {
  it('exports a valid calendar with yearly events and alarms', () => {
    const ics = buildIcs([person({ birthday: { m: 3, d: 12 }, holidays: ['eid-fitr'] })], [14, 2], today);
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(ics).toContain('RRULE:FREQ=YEARLY');
    expect(ics).toContain('TRIGGER:-P14D');
    expect(ics).toContain('Eid al-Fitr');
    expect(ics.match(/BEGIN:VEVENT/g)!.length).toBe(ics.match(/END:VEVENT/g)!.length);
  });
  it('writes personal notes using the person’s name', () => {
    const p = person({ birthday: { m: 12, d: 27, y: 1999 } });
    const m = messages(p, 'warm', occasionsFor(p, today)[0], 'Silk scarf');
    expect(m[0]).toContain('Sara');
    expect(m[0]).toContain('27th');
    expect(m[0]).toContain('makes you smile');
  });
  it('sample people produce good ideas out of the box', () => {
    const { people, history } = samplePeople('PKR', today);
    for (const p of people) expect(recommend(p, { ...ctx(p), history }).suggestions.length).toBeGreaterThanOrEqual(8);
    function ctx(p: Person) { return { budget: p.budget, currency: 'PKR', today }; }
  });
});
