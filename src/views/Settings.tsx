import { useRef } from 'react';
import { Chip, Field, toast } from '../components/ui';
import { samplePeople } from '../data/sample';
import { download } from '../lib/ics';
import { CURRENCIES } from '../lib/money';
import { actions, useStore } from '../store';
import type { AppState, Settings as S } from '../types';

const REGIONS: Record<S['region'], string> = { PK: 'Pakistan', AE: 'UAE', GB: 'United Kingdom', US: 'United States', IN: 'India', OTHER: 'Elsewhere' };
const OFFSETS = [60, 30, 14, 7, 3, 2, 1];

export default function Settings() {
  const state = useStore();
  const { settings } = state;
  const file = useRef<HTMLInputElement>(null);

  const enableNotify = async () => {
    if (settings.notify) return actions.settings({ notify: false });
    if (typeof Notification === 'undefined') return toast('This browser doesn’t support notifications');
    const perm = await Notification.requestPermission();
    if (perm === 'granted') { actions.settings({ notify: true }); toast('Reminders on 🔔'); }
    else toast('Notifications were blocked in your browser settings');
  };

  const restore = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as AppState;
      if (!Array.isArray(data.people) || !Array.isArray(data.history)) throw new Error();
      if (confirm(`Replace everything with this backup (${data.people.length} people)?`)) { actions.replace(data); toast('Backup restored ✓'); }
    } catch { toast('That file isn’t a Gift Finder backup'); }
  };

  return (
    <div className="stack narrow">
      <div className="page-head"><div><p className="eyebrow">Settings</p><h1>Make it yours</h1></div></div>

      <section className="card stack">
        <h3>Money & shops</h3>
        <div className="row2">
          <Field label="Currency" hint="Idea prices are typical ranges, converted approximately.">
            <select value={settings.currency} onChange={(e) => actions.settings({ currency: e.target.value })}>
              {Object.keys(CURRENCIES).map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Where you shop" hint="Chooses which real shops we search.">
            <select value={settings.region} onChange={(e) => actions.settings({ region: e.target.value as S['region'] })}>
              {Object.entries(REGIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
      </section>

      <section className="card stack">
        <h3>Reminders</h3>
        <Field label="Remind me this many days before each occasion">
          <div className="chips">
            {OFFSETS.map((d) => (
              <Chip key={d} on={settings.reminders.includes(d)} onClick={() => actions.settings({
                reminders: settings.reminders.includes(d) ? settings.reminders.filter((x) => x !== d) : [...settings.reminders, d].sort((a, b) => b - a),
              })}>{d} {d === 1 ? 'day' : 'days'}</Chip>
            ))}
          </div>
        </Field>
        <Field label="Show on home for the next">
          <select value={settings.horizon} onChange={(e) => actions.settings({ horizon: Number(e.target.value) })}>
            {[30, 60, 90, 180].map((d) => <option key={d} value={d}>{d} days</option>)}
          </select>
        </Field>
        <div className="tri">
          <span>Browser notifications <span className="muted">— shown when you open the app on a reminder day</span></span>
          <Chip on={settings.notify} onClick={enableNotify}>{settings.notify ? '🔔 On' : 'Off'}</Chip>
        </div>
        <p className="hint">For reminders even when the app is closed, use <strong>Calendar → Add to my calendar</strong>.</p>
      </section>

      <section className="card stack">
        <h3>Your data</h3>
        <p className="muted">Everything is stored privately on this device. Back it up to move to another phone or browser.</p>
        <div className="chips">
          <button className="btn small" onClick={() => download(`gift-finder-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json')}>Download backup</button>
          <button className="btn small ghost" onClick={() => file.current?.click()}>Restore backup</button>
          <button className="btn small ghost" onClick={() => { actions.merge(samplePeople(settings.currency)); toast('Sample people added'); }}>Add sample people</button>
          <button className="btn small ghost danger" onClick={() => confirm('Delete all people, history and settings on this device?') && actions.reset()}>Erase everything</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = ''; }} />
      </section>
    </div>
  );
}
