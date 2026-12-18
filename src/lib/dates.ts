import type { HolidayKey, MonthDay, Person } from '../types';

export const DAY = 86_400_000;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const onYear = (md: MonthDay, y: number) => new Date(y, md.m - 1, md.m === 2 && md.d === 29 && !isLeap(y) ? 28 : md.d);

/** Next date (today included) a yearly month/day falls on. */
export function nextOf(md: MonthDay, today: Date): Date {
  const t = startOfDay(today);
  const d = onYear(md, t.getFullYear());
  return d < t ? onYear(md, t.getFullYear() + 1) : d;
}

const nthSunday = (y: number, month: number, n: number) => {
  const first = new Date(y, month, 1);
  return new Date(y, month, 1 + ((7 - first.getDay()) % 7) + (n - 1) * 7);
};

// Lunar/lunisolar holidays: published estimates; the exact day can shift by one with moon sighting.
const LUNAR: Record<'eid-fitr' | 'eid-adha' | 'diwali', Record<number, [number, number]>> = {
  'eid-fitr': { 2025: [3, 31], 2026: [3, 20], 2027: [3, 10], 2028: [2, 27], 2029: [2, 15], 2030: [2, 5], 2031: [1, 25], 2032: [1, 14] },
  'eid-adha': { 2025: [6, 7], 2026: [5, 27], 2027: [5, 17], 2028: [5, 5], 2029: [4, 24], 2030: [4, 13], 2031: [4, 2], 2032: [3, 22] },
  diwali: { 2025: [10, 20], 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2] },
};

export const HOLIDAYS: Record<HolidayKey, { label: string; emoji: string; approx?: boolean; on: (y: number) => Date | null }> = {
  'eid-fitr': { label: 'Eid al-Fitr', emoji: '🌙', approx: true, on: (y) => lunar('eid-fitr', y) },
  'eid-adha': { label: 'Eid al-Adha', emoji: '🌙', approx: true, on: (y) => lunar('eid-adha', y) },
  diwali: { label: 'Diwali', emoji: '🪔', approx: true, on: (y) => lunar('diwali', y) },
  christmas: { label: 'Christmas', emoji: '🎄', on: (y) => new Date(y, 11, 25) },
  valentines: { label: "Valentine's Day", emoji: '💝', on: (y) => new Date(y, 1, 14) },
  'mothers-day': { label: "Mother's Day", emoji: '💐', on: (y) => nthSunday(y, 4, 2) },
  'fathers-day': { label: "Father's Day", emoji: '👔', on: (y) => nthSunday(y, 5, 3) },
  'new-year': { label: 'New Year', emoji: '✨', on: (y) => new Date(y, 0, 1) },
};

function lunar(k: keyof typeof LUNAR, y: number) {
  const md = LUNAR[k][y];
  return md ? new Date(y, md[0] - 1, md[1]) : null;
}

function nextHoliday(k: HolidayKey, today: Date): Date | null {
  const t = startOfDay(today);
  for (const y of [t.getFullYear(), t.getFullYear() + 1]) {
    const d = HOLIDAYS[k].on(y);
    if (d && d >= t) return d;
  }
  return null;
}

export type OccasionKind = 'birthday' | 'anniversary' | 'custom' | HolidayKey;

export interface Occasion {
  key: string;
  personId: string;
  kind: OccasionKind;
  label: string;
  emoji: string;
  date: Date;
  days: number;
  /** age turning, or years together */
  years?: number;
  approx?: boolean;
}

export function occasionsFor(p: Person, today: Date): Occasion[] {
  const out: Occasion[] = [];
  const add = (kind: OccasionKind, id: string, label: string, emoji: string, date: Date | null, extra: Partial<Occasion> = {}) => {
    if (!date) return;
    out.push({ key: `${p.id}:${kind}:${id}:${isoDate(date)}`, personId: p.id, kind, label, emoji, date, days: daysBetween(today, date), ...extra });
  };
  if (p.birthday) {
    const d = nextOf(p.birthday, today);
    add('birthday', 'b', 'Birthday', '🎂', d, { years: p.birthday.y ? d.getFullYear() - p.birthday.y : undefined });
  }
  if (p.anniversary) {
    const d = nextOf(p.anniversary, today);
    add('anniversary', 'a', 'Anniversary', '💍', d, { years: p.anniversary.y ? d.getFullYear() - p.anniversary.y : undefined });
  }
  for (const h of p.holidays) add(h, h, HOLIDAYS[h].label, HOLIDAYS[h].emoji, nextHoliday(h, today), { approx: HOLIDAYS[h].approx });
  for (const c of p.custom) add('custom', c.id, c.label, '⭐', nextOf(c.date, today));
  return out.sort((a, b) => a.days - b.days);
}

export const upcoming = (people: Person[], today: Date, horizon = 400) =>
  people.flatMap((p) => occasionsFor(p, today)).filter((o) => o.days <= horizon).sort((a, b) => a.days - b.days);

/** The planning stage an occasion is in: think → explore → choose → order → deliver. */
export function stage(days: number): { label: string; hint: string; tone: 'calm' | 'soon' | 'now' } {
  if (days <= 0) return { label: 'Today', hint: 'Make it special — a message goes a long way.', tone: 'now' };
  if (days <= 2) return { label: 'Deliver', hint: 'Confirm delivery or plan the surprise.', tone: 'now' };
  if (days <= 7) return { label: 'Order now', hint: 'Choose and order so it arrives in time.', tone: 'soon' };
  if (days <= 14) return { label: 'Choose', hint: 'Narrow down your shortlist.', tone: 'soon' };
  if (days <= 30) return { label: 'Explore', hint: 'A good time to explore ideas.', tone: 'calm' };
  return { label: 'On the horizon', hint: 'Plenty of time.', tone: 'calm' };
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtMD = (md: MonthDay) => `${md.d} ${MONTHS[md.m - 1]}${md.y ? ` ${md.y}` : ''}`;
export const fmtDate = (d: Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => d.toLocaleDateString(undefined, opts);
export const inDays = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `in ${n} days`);
export const ordinal = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
