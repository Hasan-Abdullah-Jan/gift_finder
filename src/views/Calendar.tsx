import { Avatar } from '../components/ui';
import { OccasionPill } from '../components/gift';
import { fmtDate, inDays, MONTHS, upcoming } from '../lib/dates';
import { buildIcs, download } from '../lib/ics';
import { firstName } from '../lib/insights';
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
