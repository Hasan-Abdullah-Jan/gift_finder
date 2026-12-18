import { useState } from 'react';
import { Avatar, Chip } from '../components/ui';
import { GiveSheet, REACT } from '../components/gift';
import { byId } from '../data/gifts';
import { fmtDate, parseIso } from '../lib/dates';
import { money } from '../lib/money';
import { href } from '../lib/router';
import { actions, useStore } from '../store';

export default function History() {
  const { history, people, settings } = useStore();
  const [who, setWho] = useState('');
  const [log, setLog] = useState(false);
  const list = [...history].filter((h) => !who || h.personId === who).sort((a, b) => b.date.localeCompare(a.date));
  const years = [...new Set(list.map((h) => h.date.slice(0, 4)))];
  const spent = list.reduce((s, h) => s + (h.price ?? 0), 0);
  const loved = list.filter((h) => h.reaction === 'loved').length;
  const target = people.find((p) => p.id === who) ?? people[0];

  return (
    <div className="stack">
      <div className="page-head">
        <div><p className="eyebrow">Gift history</p><h1>Every gift, remembered</h1></div>
        {people.length > 0 && <button className="btn" onClick={() => setLog(true)}>+ Log a gift</button>}
      </div>
      {people.length > 1 && (
        <div className="chips">
          <Chip on={!who} onClick={() => setWho('')}>Everyone</Chip>
          {people.map((p) => <Chip key={p.id} on={who === p.id} onClick={() => setWho(p.id)}>{p.name}</Chip>)}
        </div>
      )}
      {list.length > 0 && (
        <section className="stats">
          <div><strong>{list.length}</strong><span>gifts</span></div>
          <div><strong>{loved}</strong><span>loved</span></div>
          <div><strong>{spent ? money(spent, settings.currency) : '—'}</strong><span>spent</span></div>
        </section>
      )}
      {!list.length && (
        <div className="empty"><span>❖</span><h3>No gifts logged yet</h3>
          <p className="muted">Log what you give and how it landed. We’ll avoid repeats and learn what they love.</p></div>
      )}
      {years.map((y) => (
        <section key={y} className="card">
          <div className="card-head"><h3>{y}</h3></div>
          <ul className="rows timeline">
            {list.filter((h) => h.date.startsWith(y)).map((h) => {
              const p = people.find((x) => x.id === h.personId);
              return p ? (
                <li key={h.id} className="row">
                  <span className="emoji-tile">{(h.conceptId && byId.get(h.conceptId)?.emoji) || '🎁'}</span>
                  <span className="row-main">
                    <strong>{h.title}</strong>
                    <span className="muted"><a href={href(`/people/${p.id}`)} className="inline-person"><Avatar person={p} size={18} /> {p.name}</a> · {fmtDate(parseIso(h.date))}{h.occasion ? ` · ${h.occasion}` : ''}{h.price ? ` · ${money(h.price, settings.currency)}` : ''}</span>
                  </span>
                  <select className="reaction" value={h.reaction ?? ''} onChange={(e) => actions.patchGift(h.id, { reaction: (e.target.value || undefined) as never })} aria-label="Reaction">
                    <option value="">How was it?</option>
                    {Object.entries(REACT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                  <button className="icon-btn" aria-label="Delete" onClick={() => confirm('Delete this gift from history?') && actions.removeGift(h.id)}>✕</button>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      ))}
      {log && target && <GiveSheet open onClose={() => setLog(false)} person={target} />}
    </div>
  );
}
