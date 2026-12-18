import type { Person } from '../types';
import type { Occasion } from './dates';
import { ordinal } from './dates';

export type Tone = 'warm' | 'romantic' | 'playful' | 'formal';
export const TONES: Tone[] = ['warm', 'romantic', 'playful', 'formal'];

const NICK: Partial<Record<Person['relation'], string>> = { mother: 'Mum', father: 'Dad', grandparent: 'Grandma' };

/** A few hand-written lines per occasion and tone; {n} = name, {g} = gift line. */
const LINES: Record<string, Partial<Record<Tone, string[]>>> = {
  birthday: {
    warm: ['Happy {age}birthday, {n}! You make every room warmer just by being in it. {g}', 'Happy birthday, {n}. Grateful for you today and every day. {g}', '{n}, wishing you a year as kind and bright as you are. Happy birthday! {g}'],
    romantic: ['Happy birthday, my love. Every year with you is my favourite one. {g}', '{n}, the world got luckier the day you were born — and so did I. {g}', 'To the person who makes ordinary days feel like celebrations: happy birthday. {g}'],
    playful: ['Happy birthday, {n}! Officially vintage, still adorable. {g}', 'Another lap around the sun and you’re still the coolest person I know. {g}', 'Cake first, questions later. Happy birthday, {n}! {g}'],
    formal: ['Wishing you a very happy birthday, {n}, and a wonderful year ahead. {g}', 'Warm wishes on your birthday, {n}. May the year bring you success and joy. {g}'],
  },
  anniversary: {
    warm: ['Happy {age}anniversary, {n}. Thank you for every single day. {g}'],
    romantic: ['{n}, {age}years and I’d choose you again in a heartbeat. Happy anniversary. {g}', 'Happy anniversary, my love. Here’s to all the chapters still unwritten. {g}', 'Of all my favourite places, next to you is still number one. Happy anniversary. {g}'],
    playful: ['Happy anniversary to my favourite person to annoy. {g}', 'Still putting up with me? Happy anniversary, {n}! {g}'],
    formal: ['Warmest congratulations on your anniversary, {n}. {g}'],
  },
  eid: {
    warm: ['Eid Mubarak, {n}! May this Eid fill your home with peace, love and barakah. {g}', 'Eid Mubarak! Sending you love and duas today. {g}'],
    romantic: ['Eid Mubarak, my love. You are my favourite blessing. {g}'],
    playful: ['Eid Mubarak, {n}! Eidi is attached 😄 {g}'],
    formal: ['Eid Mubarak, {n}. Wishing you and your family a blessed celebration. {g}'],
  },
  'mothers-day': { warm: ['Happy Mother’s Day, {n}. Everything good in me started with you. {g}', 'For all the things you did that nobody noticed — I noticed. Happy Mother’s Day. {g}'] },
  'fathers-day': { warm: ['Happy Father’s Day, {n}. Thank you for showing me how it’s done. {g}', 'To my first hero — happy Father’s Day. {g}'] },
  valentines: { romantic: ['Happy Valentine’s Day, {n}. You’re my favourite hello and my hardest goodbye. {g}', 'Every day is Valentine’s with you — today I just get to say it louder. {g}'] },
  generic: {
    warm: ['Thinking of you, {n}. Just because. {g}', 'Saw this and thought of you straight away, {n}. {g}', '{n}, a little something to say you matter to me. {g}'],
    romantic: ['No reason at all — just that I love you, {n}. {g}', 'A small surprise for the person who makes every day better. {g}'],
    playful: ['Surprise! No occasion needed, {n}. {g}', 'Consider this a random act of appreciation. {g}'],
    formal: ['With warm regards and sincere appreciation, {n}. {g}', 'Thank you for everything, {n}. Wishing you all the best. {g}'],
  },
};

const groupOf = (o?: Occasion) => !o ? 'generic' : o.kind.startsWith('eid') ? 'eid' : LINES[o.kind] ? o.kind : 'generic';

export function messages(p: Person, tone: Tone, occasion?: Occasion, gift?: string): string[] {
  const g = groupOf(occasion);
  const pool = LINES[g][tone] ?? LINES[g].warm ?? LINES.generic[tone]!;
  const name = NICK[p.relation] && tone !== 'formal' ? NICK[p.relation]! : p.name.split(' ')[0];
  const age = occasion?.years && occasion.years > 0 ? `${ordinal(occasion.years)} ` : '';
  return pool.map((t) => t.replaceAll('{n}', name).replaceAll('{age}', age).replace('{g}', gift ? 'I hope this little something makes you smile.' : '').trim());
}
