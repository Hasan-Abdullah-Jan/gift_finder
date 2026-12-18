import type { Person } from '../types';
import { HOLIDAYS } from './dates';

/**
 * A calendar file with yearly events and alarms at each reminder offset —
 * works in Google Calendar, Apple Calendar and Outlook, no server needed.
 */
export function buildIcs(people: Person[], reminders: number[], now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const alarms = (label: string) => reminders.flatMap((d) => [
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(label)} in ${d} day${d === 1 ? '' : 's'}`, `TRIGGER:-P${d}D`, 'END:VALARM',
  ]);
  const ev = (uid: string, date: Date, title: string, yearly: boolean) => [
    'BEGIN:VEVENT', `UID:${uid}@giftfinder`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1))}`,
    `SUMMARY:${esc(title)}`, ...(yearly ? ['RRULE:FREQ=YEARLY'] : []), 'TRANSP:TRANSPARENT', ...alarms(title), 'END:VEVENT',
  ];
  const y = now.getFullYear();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gift Finder//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Gift Finder'];
  for (const p of people) {
    const md = (m: number, d: number, yr?: number) => new Date(yr ?? y, m - 1, d);
    if (p.birthday) lines.push(...ev(`${p.id}-b`, md(p.birthday.m, p.birthday.d, p.birthday.y), `🎂 ${p.name}’s birthday`, true));
    if (p.anniversary) lines.push(...ev(`${p.id}-a`, md(p.anniversary.m, p.anniversary.d, p.anniversary.y), `💍 Anniversary with ${p.name}`, true));
    for (const c of p.custom) lines.push(...ev(`${p.id}-${c.id}`, md(c.date.m, c.date.d), `⭐ ${p.name}: ${c.label}`, true));
  }
  // One event per holiday, listing everyone who celebrates it.
  for (const h of Object.keys(HOLIDAYS) as (keyof typeof HOLIDAYS)[]) {
    const names = people.filter((p) => p.holidays.includes(h)).map((p) => p.name.split(' ')[0]);
    if (!names.length) continue;
    for (const yr of [y, y + 1, y + 2]) {
      const d = HOLIDAYS[h].on(yr);
      if (d) lines.push(...ev(`${h}-${yr}`, d, `${HOLIDAYS[h].emoji} ${HOLIDAYS[h].label} — gifts for ${names.join(', ')}`, false));
    }
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
