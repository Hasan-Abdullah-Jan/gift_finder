/** A greeting card lives entirely in its link: no server, no account, nothing stored. */
export interface CardData { to: string; from?: string; msg: string; emoji: string; theme: Theme }
export type Theme = 'birthday' | 'love' | 'eid' | 'festive' | 'warm';

export const themeFor = (kind?: string): Theme =>
  !kind ? 'warm' : kind === 'birthday' ? 'birthday' : ['anniversary', 'valentines'].includes(kind) ? 'love'
    : kind.startsWith('eid') ? 'eid' : ['christmas', 'diwali', 'new-year'].includes(kind) ? 'festive' : 'warm';

export function encodeCard(c: CardData): string {
  const bytes = new TextEncoder().encode(JSON.stringify([c.to, c.from ?? '', c.msg, c.emoji, c.theme]));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeCard(s: string): CardData | null {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const [to, from, msg, emoji, theme] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    if (typeof to !== 'string' || typeof msg !== 'string') return null;
    return { to: to.slice(0, 60), from: String(from).slice(0, 60) || undefined, msg: msg.slice(0, 600), emoji: String(emoji).slice(0, 8), theme: (['birthday', 'love', 'eid', 'festive', 'warm'].includes(theme) ? theme : 'warm') as Theme };
  } catch {
    return null;
  }
}

export const cardUrl = (c: CardData, origin = location.origin) => `${origin}/#/card?d=${encodeCard(c)}`;
