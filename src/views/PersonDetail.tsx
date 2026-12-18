import { useState, type ReactNode } from 'react';
import { Avatar, Bar, ChipPicker, toast } from '../components/ui';
import { GiftCard, GiveSheet, MessageSheet, OccasionPill, REACT } from '../components/gift';
import { byId, INTERESTS, VIBES } from '../data/gifts';
import { fmtDate, fmtMD, inDays, occasionsFor, parseIso } from '../lib/dates';
import { completeness, firstName, possessive, pulse } from '../lib/insights';
import { money } from '../lib/money';
import { go, href } from '../lib/router';
import { actions, useStore } from '../store';
import type { Person } from '../types';
import { findLink, occasionTitle } from './Home';
import { RELATIONS } from './PersonEditor';

export default function PersonDetail({ id }: { id: string }) {
  const { people, history, shortlist, settings } = useStore();
  const p = people.find((x) => x.id === id);
  const [whisper, setWhisper] = useState('');
  const [give, setGive] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  if (!p) return <div className="empty"><h3>Not found</h3><a className="btn" href={href('/people')}>Back to people</a></div>;

  const today = new Date();
  const occ = occasionsFor(p, today);
  const gifts = history.filter((h) => h.personId === p.id);
  const saved = shortlist.filter((s) => s.personId === p.id);
  const pl = pulse(p, history, today);
  const pct = completeness(p);
  const name = firstName(p);

  return (
    <div className="stack">
      <section className="profile-head card">
        <Avatar person={p} size={84} ring={p.cadence ? pl.due : undefined} />
        <div className="profile-main">
          <p className="eyebrow">{RELATIONS[p.relation]}{p.city ? ` · ${p.city}` : ''}</p>
          <h1>{p.name}</h1>
          <p className="muted">
            {p.birthday ? `🎂 ${fmtMD(p.birthday)}` : 'No birthday yet'}
            {p.anniversary ? ` · 💍 ${fmtMD(p.anniversary)}` : ''}
            {' · '}Budget {money(p.budget.min, settings.currency)}–{money(p.budget.max, settings.currency)}
          </p>
          <div className="complete"><Bar value={pct} /><span className="muted">Profile {pct}% complete</span></div>
        </div>
        <div className="profile-actions">
          <button className="btn" onClick={() => go(`/find?p=${p.id}${occ[0] ? `&o=${encodeURIComponent(occ[0].key)}` : ''}`)}>Find a gift</button>
          <a className="btn ghost" href={href(`/people/${p.id}/edit`)}>Edit</a>
        </div>
      </section>

      <Question key={`${p.id}:${p.asked?.length ?? 0}`} p={p} />

      <div className="grid-2">
        <div className="stack">
          <section className="card">
            <div className="card-head"><h3>Upcoming</h3></div>
            {occ.length ? (
              <ul className="rows">
                {occ.slice(0, 6).map((o) => (
                  <li key={o.key}><a className="row" href={href(findLink(o))}>
                    <span className="emoji-tile">{o.emoji}</span>
                    <span className="row-main"><strong>{occasionTitle(o, name)}</strong><span className="muted">{fmtDate(o.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}{o.approx ? ' (approx.)' : ''} · {inDays(o.days)}</span></span>
                    <OccasionPill o={o} />
                  </a></li>
                ))}
              </ul>
            ) : <p className="muted">Add a birthday or occasion so we can remind you. <a className="link" href={href(`/people/${p.id}/edit`)}>Add dates →</a></p>}
            {p.cadence > 0 && (
              <p className="muted pulse-line">
                {pl.since === undefined ? 'No gifts logged yet.' : pl.since === 0 ? 'Last gift: today.' : `Last gift ${pl.since} day${pl.since === 1 ? '' : 's'} ago.`} You like to surprise {name} {p.cadence === 30 ? 'monthly' : `every ${p.cadence / 30} months`}.
                {pl.overdue && <> <a className="link" href={href(`/find?p=${p.id}`)}>A just-because gift is due →</a></>}
              </p>
            )}
          </section>

          <section className="card whisper-card">
            <div className="card-head"><h3>💭 Things {name} mentioned</h3></div>
            <p className="muted">Heard {possessive(p)} say “I’d love…”? Save it — we’ll bring it back when it matters, and match it to gifts.</p>
            <form className="whisper-form" onSubmit={(e) => { e.preventDefault(); actions.addWhisper(p.id, whisper); setWhisper(''); if (whisper.trim()) toast('Saved. We’ll remember 💭'); }}>
              <input value={whisper} onChange={(e) => setWhisper(e.target.value)} placeholder={`e.g. “${name} wants a new perfume”`} />
              <button className="btn small" disabled={!whisper.trim()}>Save</button>
            </form>
            <ul className="whispers">
              {p.whispers.map((w) => (
                <li key={w.id} className={w.done ? 'done' : ''}>
                  <span>“{w.text}” <span className="muted">· {fmtDate(parseIso(w.at))}</span></span>
                  <span className="inline">
                    <button className="icon-btn" title={w.done ? 'Mark as not done' : 'Got it for them'} onClick={() => actions.patchPerson(p.id, { whispers: p.whispers.map((x) => x.id === w.id ? { ...x, done: !x.done } : x) })}>{w.done ? '↺' : '✓'}</button>
                    <button className="icon-btn" title="Delete" onClick={() => actions.patchPerson(p.id, { whispers: p.whispers.filter((x) => x.id !== w.id) })}>✕</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <div className="card-head"><h3>Gift DNA</h3><a className="link" href={href(`/people/${p.id}/edit`)}>Edit →</a></div>
            <div className="dna">
              {p.interests.map((i) => <span key={i} className="tag">{INTERESTS[i] ?? i}</span>)}
              {p.vibes.map((v) => <span key={v} className="tag vibe">{VIBES[v]}</span>)}
              {p.avoid.map((a) => <span key={a} className="tag avoid">✕ {a}</span>)}
              {!p.interests.length && !p.vibes.length && <span className="muted">Add interests and style for sharper ideas.</span>}
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <div className="card-head"><h3>Shortlist</h3></div>
            {saved.length ? saved.map((s) => {
              const c = byId.get(s.conceptId);
              return c ? <GiftCard key={s.id} compact concept={c} person={p} shortItem={s} onGive={() => setGive(c.id)} onMessage={() => setNote(c.name)} /> : null;
            }) : <p className="muted">Tap ♡ on any idea to save it here.</p>}
          </section>

          <section className="card">
            <div className="card-head"><h3>Gift history</h3><button className="link" onClick={() => setGive('')}>+ Log a gift</button></div>
            {gifts.length ? (
              <ul className="rows">
                {gifts.map((g) => (
                  <li key={g.id} className="row">
                    <span className="emoji-tile">{(g.conceptId && byId.get(g.conceptId)?.emoji) || '🎁'}</span>
                    <span className="row-main"><strong>{g.title}</strong><span className="muted">{fmtDate(parseIso(g.date), { day: 'numeric', month: 'short', year: 'numeric' })}{g.occasion ? ` · ${g.occasion}` : ''}{g.price ? ` · ${money(g.price, settings.currency)}` : ''}</span></span>
                    <select className="reaction" value={g.reaction ?? ''} onChange={(e) => actions.patchGift(g.id, { reaction: (e.target.value || undefined) as never })} aria-label="Reaction">
                      <option value="">How was it?</option>
                      {Object.entries(REACT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">Gifts you give appear here — so you never repeat yourself.</p>}
          </section>

          <button className="btn ghost danger self-start" onClick={() => {
            if (confirm(`Remove ${p.name} and all their history? This can’t be undone.`)) { actions.removePerson(p.id); go('/people'); }
          }}>Remove {name}</button>
        </div>
      </div>

      {give !== null && <GiveSheet key={give} open onClose={() => setGive(null)} person={p} concept={give ? byId.get(give) : undefined} occasion={occ[0]?.days <= 14 ? occ[0] : undefined} />}
      {note !== null && <MessageSheet open onClose={() => setNote(null)} person={p} occasion={occ[0]?.days <= 30 ? occ[0] : undefined} gift={note} />}
    </div>
  );
}

/** One small question at a time — the profile gets smarter without a long form. */
function Question({ p }: { p: Person }) {
  const [interests, setInterests] = useState(p.interests);
  const [vibes, setVibes] = useState<string[]>(p.vibes);
  const [text, setText] = useState('');
  const asked = p.asked ?? [];
  const name = firstName(p);
  const done = (key: string, patch: Partial<Person> = {}) => { actions.patchPerson(p.id, { ...patch, asked: [...asked, key] }); setText(''); toast('Thanks — ideas just got sharper ✦'); };
  const yn = (key: keyof Person['likes'], yes: string, no: string) => (
    <div className="chips">
      <button className="btn small" onClick={() => done(key, { likes: { ...p.likes, [key]: true } })}>{yes}</button>
      <button className="btn small ghost" onClick={() => done(key, { likes: { ...p.likes, [key]: false } })}>{no}</button>
    </div>
  );

  const qs: { key: string; q: string; body: ReactNode; when: boolean }[] = [
    { key: 'interests', when: p.interests.length < 3, q: `What does ${name} enjoy in ${possessive(p)} free time?`,
      body: <><ChipPicker options={INTERESTS} value={interests} onChange={setInterests} /><button className="btn small" onClick={() => done('interests', { interests })}>Save</button></> },
    { key: 'vibes', when: !p.vibes.length, q: `How would you describe ${name}?`,
      body: <><ChipPicker options={VIBES} value={vibes} onChange={setVibes} /><button className="btn small" onClick={() => done('vibes', { vibes: vibes as Person['vibes'] })}>Save</button></> },
    { key: 'practical', when: p.likes.practical === undefined, q: `Does ${name} prefer practical or emotional gifts?`, body: yn('practical', 'Practical', 'Emotional') },
    { key: 'surprises', when: p.likes.surprises === undefined, q: `Does ${name} like surprises?`, body: yn('surprises', 'Loves them', 'Prefers to know') },
    { key: 'personalized', when: p.likes.personalized === undefined, q: `Would ${name} love something personalised?`, body: yn('personalized', 'Yes!', 'Not really') },
    { key: 'experiences', when: p.likes.experiences === undefined, q: `Experiences or things for ${name}?`, body: yn('experiences', 'Experiences', 'Things') },
    { key: 'whisper', when: !p.whispers.length, q: `Has ${name} mentioned wanting anything lately?`,
      body: <form className="whisper-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { actions.addWhisper(p.id, text); done('whisper'); } }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. a new watch strap" /><button className="btn small">Save</button></form> },
    { key: 'avoid', when: !p.avoid.length, q: `Anything to avoid for ${name}?`,
      body: <form className="whisper-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) done('avoid', { avoid: [...p.avoid, text.trim().toLowerCase()] }); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. chocolate, mugs" /><button className="btn small">Save</button></form> },
  ];
  const q = qs.find((x) => x.when && !asked.includes(x.key));
  if (!q) return null;
  return (
    <section className="question card">
      <p className="eyebrow">Quick question · helps us find better gifts</p>
      <h3>{q.q}</h3>
      <div className="stack-sm">{q.body}</div>
      <button className="link skip" onClick={() => actions.patchPerson(p.id, { asked: [...asked, q.key] })}>Skip</button>
    </section>
  );
}
