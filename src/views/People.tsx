import { Avatar, Bar } from '../components/ui';
import { OccasionPill } from '../components/gift';
import { fmtDate, inDays, occasionsFor } from '../lib/dates';
import { completeness, pulse } from '../lib/insights';
import { href } from '../lib/router';
import { useStore } from '../store';
import { RELATIONS } from './PersonEditor';

export default function People() {
  const { people, history } = useStore();
  const today = new Date();
  const sorted = [...people].sort((a, b) => (occasionsFor(a, today)[0]?.days ?? 999) - (occasionsFor(b, today)[0]?.days ?? 999));
  return (
    <div className="stack">
      <div className="page-head">
        <div><p className="eyebrow">My people</p><h1>The people you love</h1></div>
        <a className="btn" href={href('/people/new')}>+ Add person</a>
      </div>
      {!people.length && (
        <div className="empty">
          <span>♡</span>
          <h3>Start with three people</h3>
          <p className="muted">Your mother, your partner, your best friend — whoever you never want to forget.</p>
          <a className="btn" href={href('/people/new')}>Add your first person</a>
        </div>
      )}
      <div className="people-grid">
        {sorted.map((p) => {
          const next = occasionsFor(p, today)[0];
          const pl = pulse(p, history, today);
          const pct = completeness(p);
          return (
            <a key={p.id} className="person-card" href={href(`/people/${p.id}`)}>
              <Avatar person={p} size={56} ring={p.cadence ? pl.due : undefined} />
              <div className="person-card-main">
                <h3>{p.name}</h3>
                <p className="muted">{RELATIONS[p.relation]}{p.city ? ` · ${p.city}` : ''}</p>
                {next ? <p className="next">{next.emoji} {next.label} · {fmtDate(next.date)} <span className="muted">({inDays(next.days)})</span> <OccasionPill o={next} /></p>
                  : <p className="muted next">No dates yet</p>}
                <div className="complete"><Bar value={pct} /><span className="muted">{pct}% profile</span></div>
              </div>
            </a>
          );
        })}
      </div>
      {people.length > 0 && <p className="hint">The ring around a photo fills up as a just-because gift becomes due.</p>}
    </div>
  );
}
