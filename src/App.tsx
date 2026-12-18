import { useEffect } from 'react';
import { Toaster } from './components/ui';
import { upcoming } from './lib/dates';
import { href, useRoute } from './lib/router';
import { actions, getState, useStore } from './store';
import Calendar from './views/Calendar';
import Card from './views/Card';
import Finder from './views/Finder';
import History from './views/History';
import Home from './views/Home';
import People from './views/People';
import PersonDetail from './views/PersonDetail';
import PersonEditor from './views/PersonEditor';
import SettingsView from './views/Settings';

const NAV = [
  { to: '/', label: 'Home', icon: '⌂', match: '' },
  { to: '/people', label: 'People', icon: '♡', match: 'people' },
  { to: '/find', label: 'Find', icon: '✦', match: 'find' },
  { to: '/history', label: 'History', icon: '❖', match: 'history' },
  { to: '/calendar', label: 'Calendar', icon: '◷', match: 'calendar' },
];

export default function App() {
  const { parts, query } = useRoute();
  const { settings, people } = useStore();
  useReminderNotifications(settings.notify, people.length);
  if (parts[0] === 'card') return <Card d={query.get('d')} />;

  const [a, b, c] = parts;
  let view;
  if (a === 'people' && b === 'new') view = <PersonEditor />;
  else if (a === 'people' && b && c === 'edit') view = <PersonEditor id={b} />;
  else if (a === 'people' && b) view = <PersonDetail id={b} />;
  else if (a === 'people') view = <People />;
  else if (a === 'find') view = <Finder />;
  else if (a === 'history') view = <History />;
  else if (a === 'calendar') view = <Calendar />;
  else if (a === 'settings') view = <SettingsView />;
  else view = <Home />;

  return (
    <div className="app">
      <header className="topbar">
        <a href={href('/')} className="brand" aria-label="Gift Finder home">
          <img src="/icon.svg" alt="" width={30} height={30} />
          <span>Gift Finder</span>
        </a>
        <nav className="topnav" aria-label="Main">
          {NAV.map((n) => <a key={n.to} href={href(n.to)} className={(a ?? '') === n.match ? 'active' : ''}>{n.label}</a>)}
        </nav>
        <a href={href('/settings')} className={`icon-btn${a === 'settings' ? ' active' : ''}`} aria-label="Settings">⚙</a>
      </header>
      <main className="main" key={parts.join('/')}>{view}</main>
      <nav className="tabbar" aria-label="Main">
        {NAV.map((n) => (
          <a key={n.to} href={href(n.to)} className={`${(a ?? '') === n.match ? 'active' : ''}${n.match === 'find' ? ' primary' : ''}`}>
            <span className="tab-icon">{n.icon}</span><span>{n.label}</span>
          </a>
        ))}
      </nav>
      <Toaster />
    </div>
  );
}

/** Local reminders: on open, notify once for any occasion hitting a reminder day. */
function useReminderNotifications(enabled: boolean, count: number) {
  useEffect(() => {
    if (!enabled || !count || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const { people, settings, notified } = getState();
    const due = upcoming(people, new Date(), Math.max(...settings.reminders, 0))
      .filter((o) => (o.days === 0 || settings.reminders.includes(o.days)) && !notified.includes(`${o.key}:${o.days}`));
    for (const o of due) {
      const p = people.find((x) => x.id === o.personId)!;
      new Notification(`${o.emoji} ${p.name} · ${o.label}`, {
        body: o.days === 0 ? 'It’s today! Send a little love.' : `${o.days} days to go — tap to find the perfect gift.`,
        icon: '/icon.svg', tag: o.key,
      });
    }
    if (due.length) actions.markNotified(due.map((o) => `${o.key}:${o.days}`));
  }, [enabled, count]);
}
