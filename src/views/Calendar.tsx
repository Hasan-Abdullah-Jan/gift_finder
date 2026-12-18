import { Avatar } from '../components/ui';
import { OccasionPill } from '../components/gift';
import { fmtDate, inDays, MONTHS, upcoming } from '../lib/dates';
import { buildIcs, download } from '../lib/ics';
import { firstName } from '../lib/insights';
import { friendly, money } from '../lib/money';

const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));
import { href } from '../lib/router';
import { useStore } from '../store';
import { findLink, occasionTitle } from './Home';

export default function Calendar() {
  const { people, settings } = useStore();
  const all = upcoming(people, new Date(), 366);
  const months = [...new Set(all.map((o) => `${o.date.getFullYear()}-${o.date.getMonth()}`))];

  return (
    <div className="stack">
      <div className="page-head">
        <div><p className="eyebrow">My calendar</p><h1>The year ahead</h1></div>
        {people.length > 0 && (
          <button className="btn" onClick={() => download('gift-finder.ics', buildIcs(people, settings.reminders), 'text/calendar')}>
            Add to my calendar
          </button>
        )}
      </div>
      {people.length > 0 && <p className="muted">Exports every date with reminders {settings.reminders.join(', ')} days ahead — works with Google, Apple and Outlook calendars.</p>}
      {all.length > 0 && <YearPlan />}
      {!all.length && <div className="empty"><span>◷</span><h3>No dates yet</h3><p className="muted">Add birthdays and occasions to your people to fill your calendar.</p></div>}
      <div className="months">
        {months.map((m) => {
          const [y, mo] = m.split('-').map(Number);
          return (
            <section key={m} className="card month">
              <div className="card-head"><h3>{MONTHS[mo]} <span className="muted">{y}</span></h3></div>
              <ul className="rows">
                {all.filter((o) => o.date.getFullYear() === y && o.date.getMonth() === mo).map((o) => {
                  const p = people.find((x) => x.id === o.personId)!;
                  return (
                    <li key={o.key}><a className="row" href={href(findLink(o))}>
                      <span className="day">{o.date.getDate()}<small>{fmtDate(o.date, { weekday: 'short' })}</small></span>
                      <Avatar person={p} size={30} />
                      <span className="row-main"><strong>{o.emoji} {occasionTitle(o, firstName(p))}</strong><span className="muted">{inDays(o.days)}{o.approx ? ' · date approx.' : ''}</span></span>
                      {o.days <= 30 && <OccasionPill o={o} />}
                    </a></li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** What the year ahead will roughly cost, so big months never come as a surprise. */
function YearPlan() {
  const { people, settings } = useStore();
  const now = new Date();
  const occ = upcoming(people, now, 365);
  const cost = (id: string) => { const p = people.find((x) => x.id === id)!; return (p.budget.min + p.budget.max) / 2; };
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const items = occ.filter((o) => o.date.getFullYear() === d.getFullYear() && o.date.getMonth() === d.getMonth());
    return { d, n: items.length, total: items.reduce((s, o) => s + cost(o.personId), 0) };
  });
  const total = months.reduce((s, m) => s + m.total, 0);
  const peak = Math.max(...months.map((m) => m.total), 1);
  const busiest = months.reduce((a, b) => (b.total > a.total ? b : a));
  return (
    <section className="card plan">
      <div className="card-head">
        <div><h3>Your gifting year</h3><p className="muted">About <strong>{money(total, settings.currency)}</strong> across {occ.length} occasions. That’s roughly {money(friendly(total / 12, settings.currency), settings.currency)} a month if you set it aside.</p></div>
      </div>
      <div className="plan-bars" role="img" aria-label={`Estimated spend per month, busiest ${MONTHS[busiest.d.getMonth()]}`}>
        {months.map((m) => (
          <div key={m.d.toISOString()} className={`plan-col${m === busiest && m.total ? ' peak' : ''}`} title={`${MONTHS[m.d.getMonth()]}: ${m.n} occasion${m.n === 1 ? '' : 's'}, about ${money(m.total, settings.currency)}`}>
            <span className="plan-val">{m.total ? short(m.total) : ''}</span>
            <span className="plan-bar" style={{ height: `${Math.max(m.total ? 8 : 2, (m.total / peak) * 100)}%` }} />
            <span className="plan-m">{MONTHS[m.d.getMonth()].slice(0, 3)}</span>
          </div>
        ))}
      </div>
      {busiest.total > 0 && <p className="hint">{MONTHS[busiest.d.getMonth()]} is your busiest month. Estimates use the middle of each person’s budget.</p>}
    </section>
  );
}
