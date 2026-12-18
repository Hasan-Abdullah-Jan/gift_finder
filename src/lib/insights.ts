import type { GiftRecord, Person } from '../types';
import { daysBetween, parseIso } from './dates';

/** How "due" a just-because gift is: 0 (just gifted) → 1 (time for a surprise). */
export function pulse(p: Person, history: GiftRecord[], today: Date) {
  const last = history.filter((h) => h.personId === p.id).map((h) => h.date).sort().pop();
  const since = last ? daysBetween(parseIso(last), today) : undefined;
  const due = p.cadence ? Math.min(1, (since ?? p.cadence) / p.cadence) : 0;
  return { last, since, due, overdue: !!p.cadence && (since === undefined || since >= p.cadence) };
}

export function completeness(p: Person) {
  const checks = [
    !!p.birthday,
    p.interests.length >= 3,
    p.vibes.length >= 1,
    Object.values(p.likes).filter((v) => v !== undefined).length >= 2,
    p.whispers.length >= 1,
    p.avoid.length >= 1 || !!p.asked?.includes('avoid'),
    !!p.city,
    p.holidays.length > 0 || !!p.anniversary || p.custom.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export const possessive = (p: Person) => (p.pronoun === 'she' ? 'her' : p.pronoun === 'he' ? 'his' : 'their');
export const objective = (p: Person) => (p.pronoun === 'she' ? 'her' : p.pronoun === 'he' ? 'him' : 'them');
export const firstName = (p: Person) => p.name.split(' ')[0];
