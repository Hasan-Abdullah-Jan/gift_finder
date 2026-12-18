import { describe as suite, expect, it } from 'vitest';
import type { Person } from '../types';
import { decodeCard, encodeCard, themeFor } from './card';
import { occasionsFor } from './dates';
import { applyDraft, describe } from './describe';
import { bundle, recommend } from './engine';
import { newPerson } from '../store';

const today = new Date(2026, 11, 18);

suite('describe someone in a sentence', () => {
  it('reads a partner description', () => {
    const { patch } = describe('My wife Sara, 25, loves cute things, flowers and jewelry. Birthday 27 Dec. Budget Rs 10k. She mentioned wanting a gold bracelet.', today);
    expect(patch).toMatchObject({ name: 'Sara', relation: 'partner', pronoun: 'she', birthday: { m: 12, d: 27, y: 2000 }, budget: { max: 10000 } });
    expect(patch.interests).toEqual(expect.arrayContaining(['cute', 'flowers', 'jewelry']));
    expect(patch.whispers?.[0].text).toBe('Wants a gold bracelet');
  });
  it('reads family, city, avoid list and holidays', () => {
    const { patch } = describe('Ammi lives in Karachi, loves perfume, chai and reading. Very traditional. Birthday 12 March. No gadgets. Eid gifts too.', today);
    expect(patch).toMatchObject({ relation: 'mother', city: 'Karachi', birthday: { m: 3, d: 12 }, avoid: ['gadgets'], holidays: ['eid-fitr', 'eid-adha'] });
    expect(patch.interests).toEqual(expect.arrayContaining(['fragrance', 'tea', 'books']));
    expect(patch.vibes).toContain('traditional');
  });
  it('handles relative dates and budget ranges, and never treats a date as an age', () => {
    const { patch, understood } = describe('my best friend Bilal is into cricket and gaming, birthday next week, budget 5,000-8,000, hates mugs', today);
    expect(patch).toMatchObject({ name: 'Bilal', relation: 'friend', birthday: { m: 12, d: 25 }, budget: { min: 5000, max: 8000 }, avoid: ['mugs'] });
    expect(understood.some((u) => u.includes('Age'))).toBe(false);
    expect(describe('Her birthday is 27 December', today).understood.some((u) => u.includes('Age'))).toBe(false);
  });
  it('merges into an existing profile without losing anything', () => {
    const p = { ...newPerson(), interests: ['books'], avoid: ['mugs'] };
    const merged = applyDraft(p, describe('My sister Hina loves art and books, hates candles', today).patch);
    expect(merged.interests).toEqual(['books', 'art']);
    expect(merged.avoid).toEqual(['mugs', 'candles']);
    expect(merged.name).toBe('Hina');
  });
});

suite('gift sets', () => {
  it('pairs the top idea with an occasion-appropriate extra inside the budget', () => {
    const p: Person = { ...newPerson(), id: 'p', name: 'Sara', relation: 'partner', pronoun: 'she', birthday: { m: 12, d: 27 }, interests: ['jewelry'], budget: { min: 5000, max: 15000 } };
    const occasion = occasionsFor(p, today)[0];
    const ctx = { occasion, budget: p.budget, currency: 'PKR', history: [], today };
    const set = bundle(recommend(p, ctx).suggestions, ctx)!;
    expect(set).toBeTruthy();
    expect(['celebration-cake', 'bouquet', 'chocolates', 'cookie-box']).toContain(set.addon.concept.id);
    expect(set.main.concept.cat).not.toBe(set.addon.concept.cat);
    expect(set.usd[0] * 280).toBeLessThanOrEqual(15000 * 1.15);
    expect(set.over).toBe(set.usd[0] * 280 > 15000);
  });
});

suite('greeting cards', () => {
  it('round-trips through the link, including Urdu and emoji', () => {
    const c = { to: 'Ammi', from: 'Hasan', msg: 'Eid Mubarak! عید مبارک 🌙 Love you', emoji: '🌙', theme: themeFor('eid-fitr') };
    const enc = encodeCard(c);
    expect(enc).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeCard(enc)).toEqual(c);
  });
  it('rejects broken links safely', () => {
    expect(decodeCard('not-a-card')).toBeNull();
  });
});
