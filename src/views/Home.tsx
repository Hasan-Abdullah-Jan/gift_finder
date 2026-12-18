import { useState } from 'react';
import { Avatar } from '../components/ui';
import { Countdown, MessageSheet, OccasionPill } from '../components/gift';
import { byId } from '../data/gifts';
import { samplePeople } from '../data/sample';
import { fmtDate, inDays, ordinal, parseIso, stage, upcoming, type Occasion } from '../lib/dates';
import { firstName, objective, pulse } from '../lib/insights';
import { go, href } from '../lib/router';
import { actions, useStore } from '../store';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export const findLink = (o: Pick<Occasion, 'personId' | 'key'>) => `/find?p=${o.personId}&o=${encodeURIComponent(o.key)}`;

export function occasionTitle(o: Occasion, name: string) {
  if (o.kind === 'birthday') return `${name}’s birthday${o.years ? ` · turning ${o.years}` : ''}`;
  if (o.kind === 'anniversary') return `Anniversary with ${name}${o.years ? ` · ${ordinal(o.years)}` : ''}`;
  return `${o.label} · ${name}`;
}

export default function Home() {
  const { people, history, shortlist, settings } = useStore();
  const [note, setNote] = useState(false);
  const today = new Date();
  if (!people.length) return <Welcome currency={settings.currency} />;

  const all = upcoming(people, today);
  const [next, ...rest] = all;
  const soon = rest.filter((o) => o.days <= settings.horizon);
  const person = (id: string) => people.find((p) => p.id === id)!;
  const nextP = next && person(next.personId);
  const nextWhisper = nextP?.whispers.find((w) => !w.done);
  const nearIds = new Set(all.filter((o) => o.days <= 14).map((o) => o.personId));
  const nudges = people.map((p) => ({ p, ...pulse(p, history, today) })).filter((x) => x.overdue && !nearIds.has(x.p.id));
  const whispers = people.flatMap((p) => p.whispers.filter((w) => !w.done).map((w) => ({ p, w })))
    .filter(({ p }) => all.some((o) => o.personId === p.id && o.days <= 60));
  const yearGifts = history.filter((h) => h.date.startsWith(String(today.getFullYear()))).length;

  return (
    <div className="stack">
      <section className="hello">
        <p className="eyebrow">{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>{greeting()}.</h1>
        <p className="muted">{all.filter((o) => o.days <= 30).length ? `${all.filter((o) => o.days <= 30).length} moment${all.filter((o) => o.days <= 30).length > 1 ? 's' : ''} to plan in the next 30 days.` : 'Nothing urgent — a perfect time for a just-because surprise.'}</p>
      </section>

      {next && nextP && (
        <section className={`hero tone-${stage(next.days).tone}`}>
          <div className="hero-main">
            <p className="eyebrow light">Next up · {next.emoji} {fmtDate(next.date, { weekday: 'short', day: 'numeric', month: 'long' })}{next.approx ? ' (approx.)' : ''}</p>
            <h2>{occasionTitle(next, firstName(nextP))}</h2>
            <p className="hero-hint"><OccasionPill o={next} /> {stage(next.days).hint}</p>
            {nextWhisper && <p className="hero-whisper">💭 Remember: “{nextWhisper.text}”</p>}
            <div className="hero-actions">
              <button className="btn light" onClick={() => go(findLink(next))}>Find the perfect gift</button>
              <button className="btn ghost light" onClick={() => setNote(true)}>Write a note</button>
            </div>
          </div>
          <Countdown days={next.days} />
          {note && <MessageSheet open onClose={() => setNote(false)} person={nextP} occasion={next} />}
        </section>
      )}

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h3>Coming up</h3><a href={href('/calendar')} className="link">Full calendar →</a></div>
          {soon.length ? (
            <ul className="rows">
              {soon.map((o) => {
                const p = person(o.personId);
                return (
                  <li key={o.key}>
                    <a className="row" href={href(findLink(o))}>
                      <Avatar person={p} size={38} />
                      <span className="row-main"><strong>{occasionTitle(o, firstName(p))}</strong><span className="muted">{o.emoji} {fmtDate(o.date)} · {inDays(o.days)}</span></span>
                      <OccasionPill o={o} />
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : <p className="muted">Nothing else in the next {settings.horizon} days.</p>}
        </section>

        <div className="stack">
          {nudges.length > 0 && (
            <section className="card">
              <div className="card-head"><h3>Gentle nudges</h3></div>
              <ul className="rows">
                {nudges.map(({ p, since }) => (
                  <li key={p.id}>
                    <a className="row" href={href(`/find?p=${p.id}`)}>
                      <Avatar person={p} size={38} ring={1} />
                      <span className="row-main">
                        <strong>{since === undefined ? `Surprise ${firstName(p)}?` : `${since} days since ${firstName(p)}’s last gift`}</strong>
                        <span className="muted">A small, unexpected something could make {objective(p)} smile.</span>
                      </span>
                      <span className="link">Ideas →</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {whispers.length > 0 && (
            <section className="card whisper-card">
              <div className="card-head"><h3>💭 Things they mentioned</h3></div>
              <ul className="rows">
                {whispers.map(({ p, w }) => (
                  <li key={w.id}><a className="row" href={href(`/find?p=${p.id}`)}>
                    <Avatar person={p} size={32} />
                    <span className="row-main"><strong>“{w.text}”</strong><span className="muted">{firstName(p)} · noted {fmtDate(parseIso(w.at))}</span></span>
                  </a></li>
                ))}
              </ul>
            </section>
          )}
          {shortlist.length > 0 && (
            <section className="card">
              <div className="card-head"><h3>Your shortlist</h3></div>
              <ul className="rows">
                {shortlist.slice(0, 5).map((s) => {
                  const p = person(s.personId), c = byId.get(s.conceptId);
                  return c && p ? (
                    <li key={s.id}><a className="row" href={href(`/people/${p.id}`)}>
                      <span className="emoji-tile">{c.emoji}</span>
                      <span className="row-main"><strong>{c.name}</strong><span className="muted">for {p.name}</span></span>
                    </a></li>
                  ) : null;
                })}
              </ul>
            </section>
          )}
          <section className="stats">
            <div><strong>{people.length}</strong><span>people</span></div>
            <div><strong>{all.filter((o) => o.days <= 30).length}</strong><span>moments · 30 days</span></div>
            <div><strong>{yearGifts}</strong><span>gifts this year</span></div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Welcome({ currency }: { currency: string }) {
  return (
    <div className="welcome">
      <p className="eyebrow">Your personal gifting assistant</p>
      <h1 className="display">Remember.<br />Discover.<br /><em>Delight.</em></h1>
      <p className="lead">Never miss a meaningful moment. Add the people you love — we’ll remind you before every occasion and find gifts that feel like <em>them</em>, in under a minute.</p>
      <div className="hero-actions">
        <a className="btn big" href={href('/people/new')}>Add someone you love</a>
        <button className="btn big ghost" onClick={() => { const s = samplePeople(currency); actions.merge(s); }}>Explore with sample people</button>
      </div>
      <div className="pillars">
        <div><span>⏰</span><h4>Remember</h4><p>Birthdays, anniversaries, Eid and the little moments — with reminders 30, 14, 7 and 2 days ahead.</p></div>
        <div><span>✦</span><h4>Discover</h4><p>Ideas matched to who they are: interests, style, budget, and what they’ve already been given.</p></div>
        <div><span>💭</span><h4>Delight</h4><p>Save things they mention wanting. We’ll bring them back right when it matters.</p></div>
      </div>
      <p className="hint center">Private by design: everything stays on this device. No account needed.</p>
    </div>
  );
}
