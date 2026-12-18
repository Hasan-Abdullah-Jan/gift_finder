import type { GiftRecord, MonthDay, Person } from '../types';
import { fromUsd, friendly } from '../lib/money';
import { isoDate } from '../lib/dates';
import { uid } from '../store';

/** Demo people whose dates fall relative to today, so the app looks alive instantly. */
export function samplePeople(currency: string, today = new Date()): { people: Person[]; history: GiftRecord[] } {
  const md = (days: number, year?: number): MonthDay => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    return { m: d.getMonth() + 1, d: d.getDate(), y: year };
  };
  const ago = (days: number) => isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days));
  const b = (lo: number, hi: number) => ({ min: friendly(fromUsd(lo, currency), currency), max: friendly(fromUsd(hi, currency), currency) });
  const base = (): Pick<Person, 'custom' | 'dismissed' | 'createdAt' | 'likes' | 'avoid' | 'whispers' | 'holidays'> =>
    ({ custom: [], dismissed: [], createdAt: ago(0), likes: {}, avoid: [], whispers: [], holidays: [] });

  const mother: Person = {
    ...base(), id: uid(), name: 'Ammi', relation: 'mother', pronoun: 'she', birthday: md(20, 1965),
    holidays: ['eid-fitr', 'eid-adha', 'mothers-day'], interests: ['fragrance', 'flowers', 'books', 'fashion', 'spirituality'],
    vibes: ['elegant', 'traditional', 'sentimental'], budget: b(20, 60), cadence: 60, city: 'Karachi',
    likes: { personalized: true }, avoid: ['gadgets'],
    whispers: [{ id: uid(), text: 'Said her favourite attar ran out', at: ago(25) }],
  };
  const partner: Person = {
    ...base(), id: uid(), name: 'Sara', relation: 'partner', pronoun: 'she', birthday: md(9, 1999), anniversary: md(140, 2022),
    holidays: ['valentines', 'eid-fitr'], interests: ['jewelry', 'flowers', 'cute', 'fashion', 'travel'],
    vibes: ['romantic', 'playful', 'elegant', 'sentimental'], budget: b(25, 40), cadence: 30, city: 'Lahore',
    likes: { surprises: true, personalized: true, practical: false }, avoid: ['kitchen'],
    whispers: [{ id: uid(), text: 'Loved that gold necklace in the mall window', at: ago(12) }],
  };
  const friend: Person = {
    ...base(), id: uid(), name: 'Bilal', relation: 'friend', pronoun: 'he', birthday: md(41),
    interests: ['cricket', 'tech', 'coffee', 'gaming'], vibes: ['playful', 'practical'], budget: b(15, 50), cadence: 0,
    likes: { experiences: true },
  };
  const father: Person = {
    ...base(), id: uid(), name: 'Abbu', relation: 'father', pronoun: 'he', birthday: md(75, 1960),
    holidays: ['eid-fitr', 'eid-adha', 'fathers-day'], interests: ['watches', 'tea', 'history', 'books'],
    vibes: ['traditional', 'practical', 'elegant'], budget: b(30, 120), cadence: 90,
  };

  const history: GiftRecord[] = [
    { id: uid(), personId: mother.id, title: 'Pashmina shawl', conceptId: 'pashmina', date: ago(95), occasion: 'Eid', reaction: 'loved', price: friendly(fromUsd(70, currency), currency) },
    { id: uid(), personId: partner.id, title: 'Seasonal bouquet, hand-delivered', conceptId: 'bouquet', date: ago(44), occasion: 'Just because', reaction: 'liked', price: friendly(fromUsd(30, currency), currency) },
  ];
  return { people: [partner, mother, friend, father], history };
}
