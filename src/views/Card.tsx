import { useMemo, useState } from 'react';
import { decodeCard } from '../lib/card';

const CONFETTI: Record<string, string[]> = {
  birthday: ['🎉', '🎈', '✨', '🎂', '💖'], love: ['💖', '🌹', '✨', '💕'], eid: ['🌙', '⭐', '✨', '🏮'],
  festive: ['✨', '🎁', '⭐', '🪔'], warm: ['✨', '💛', '🌸', '🎁'],
};

/** The page a recipient opens: an envelope that opens into your note. */
export default function Card({ d }: { d: string | null }) {
  const card = useMemo(() => (d ? decodeCard(d) : null), [d]);
  const [open, setOpen] = useState(false);
  const bits = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ i, left: Math.random() * 100, delay: Math.random() * 1.6, dur: 3 + Math.random() * 3, size: 16 + Math.random() * 18 })), []);
  if (!card) return (
    <div className="card-page theme-warm"><div className="card-paper open"><h2>This card couldn’t be opened</h2><p>The link may be incomplete. Ask the sender to share it again.</p><a className="btn" href="/">Visit Gift Finder</a></div></div>
  );
  const pieces = CONFETTI[card.theme];
  return (
    <div className={`card-page theme-${card.theme}`}>
      {open && <div className="confetti" aria-hidden>{bits.map((b) => (
        <span key={b.i} style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, fontSize: b.size }}>{pieces[b.i % pieces.length]}</span>
      ))}</div>}
      {!open ? (
        <button className="envelope" onClick={() => setOpen(true)} aria-label="Open your card">
          <span className="env-flap" />
          <span className="env-seal">{card.emoji}</span>
          <span className="env-to">For {card.to}</span>
          <span className="env-tap">Tap to open</span>
        </button>
      ) : (
        <article className="card-paper open">
          <div className="card-emoji">{card.emoji}</div>
          <p className="card-to">Dear {card.to},</p>
          <p className="card-msg">{card.msg}</p>
          {card.from && <p className="card-from">With love,<br /><strong>{card.from}</strong></p>}
        </article>
      )}
      <a className="card-footer" href="/">Made with Gift Finder · never miss a meaningful moment</a>
    </div>
  );
}
