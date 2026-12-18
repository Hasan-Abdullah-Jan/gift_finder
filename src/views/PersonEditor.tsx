import { useState } from 'react';
import { Chip, ChipPicker, Field } from '../components/ui';
import { INTERESTS, VIBES } from '../data/gifts';
import { applyDraft, describe } from '../lib/describe';
import { HOLIDAYS, MONTHS } from '../lib/dates';
import { friendly, fromUsd } from '../lib/money';
import { go } from '../lib/router';
import { actions, newPerson, uid, useStore } from '../store';
import type { HolidayKey, MonthDay, Person, Pronoun, Relation } from '../types';

export const RELATIONS: Record<Relation, string> = {
  partner: 'Partner', mother: 'Mother', father: 'Father', sibling: 'Sibling', child: 'Child', grandparent: 'Grandparent',
  relative: 'Relative', friend: 'Friend', colleague: 'Colleague', boss: 'Boss / mentor', client: 'Client',
};

const CADENCE: [number, string][] = [[0, 'Only on occasions'], [30, 'Every month'], [60, 'Every 2 months'], [90, 'Every 3 months'], [180, 'Twice a year']];

const SUGGESTED: Partial<Record<Relation, HolidayKey[]>> = { mother: ['mothers-day'], father: ['fathers-day'], partner: ['valentines'] };

export default function PersonEditor({ id }: { id?: string }) {
  const { people, settings } = useStore();
  const existing = id ? people.find((p) => p.id === id) : undefined;
  const [p, setP] = useState<Person>(() => existing ?? {
    ...newPerson(),
    budget: { min: friendly(fromUsd(20, settings.currency), settings.currency), max: friendly(fromUsd(60, settings.currency), settings.currency) },
  });
  if (id && !existing) return <p className="muted">This person no longer exists.</p>;
  const up = (patch: Partial<Person>) => setP((x) => ({ ...x, ...patch }));
  const likes = (k: keyof Person['likes'], v: boolean | undefined) => up({ likes: { ...p.likes, [k]: v } });
  const valid = p.name.trim() && p.budget.max >= p.budget.min;

  const save = () => {
    if (!valid) return;
    actions.savePerson({ ...p, name: p.name.trim(), city: p.city?.trim() || undefined, custom: p.custom.filter((c) => c.label.trim()) });
    go(`/people/${p.id}`);
  };

  return (
    <form className="stack editor" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="page-head">
        <div><p className="eyebrow">{existing ? 'Edit profile' : 'New person'}</p><h1>{p.name.trim() || 'Someone you love'}</h1></div>
      </div>

      {!existing && <MagicFill onApply={(d) => setP((x) => applyDraft(x, d))} />}

      <section className="card stack">
        <h3>The basics</h3>
        <Field label="Name"><input value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="e.g. Ammi, Sara, Bilal" autoFocus={!existing} required /></Field>
        <div className="row2">
          <Field label="Relationship">
            <select value={p.relation} onChange={(e) => {
              const r = e.target.value as Relation;
              const pronoun: Pronoun = r === 'mother' ? 'she' : r === 'father' ? 'he' : p.pronoun;
              up({ relation: r, pronoun, holidays: existing ? p.holidays : [...new Set([...p.holidays.filter((h) => !Object.values(SUGGESTED).flat().includes(h)), ...(SUGGESTED[r] ?? [])])] });
            }}>
              {Object.entries(RELATIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Pronouns">
            <select value={p.pronoun} onChange={(e) => up({ pronoun: e.target.value as Pronoun })}>
              <option value="she">she / her</option><option value="he">he / him</option><option value="they">they / them</option>
            </select>
          </Field>
        </div>
        <div className="row2">
          <Field label="Birthday" hint="Year is optional — add it to see their age."><MonthDayInput value={p.birthday} onChange={(birthday) => up({ birthday })} /></Field>
          <Field label="Anniversary" hint="Wedding or relationship, if relevant."><MonthDayInput value={p.anniversary} onChange={(anniversary) => up({ anniversary })} /></Field>
        </div>
        <Field label="City" hint="Used to find local flowers, cakes and experiences."><input value={p.city ?? ''} onChange={(e) => up({ city: e.target.value })} placeholder="e.g. Karachi" /></Field>
      </section>

      <section className="card stack">
        <h3>Occasions they celebrate</h3>
        <div className="chips">
          {(Object.keys(HOLIDAYS) as HolidayKey[]).map((h) => (
            <Chip key={h} on={p.holidays.includes(h)} onClick={() => up({ holidays: p.holidays.includes(h) ? p.holidays.filter((x) => x !== h) : [...p.holidays, h] })}>
              {HOLIDAYS[h].emoji} {HOLIDAYS[h].label}
            </Chip>
          ))}
        </div>
        {p.custom.map((c, i) => (
          <div className="row2 custom-occ" key={c.id}>
            <input value={c.label} placeholder="e.g. Graduation, Promotion" onChange={(e) => up({ custom: p.custom.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <div className="inline">
              <MonthDayInput value={c.date} noYear onChange={(d) => d && up({ custom: p.custom.map((x, j) => (j === i ? { ...x, date: d } : x)) })} />
              <button type="button" className="icon-btn" aria-label="Remove occasion" onClick={() => up({ custom: p.custom.filter((_, j) => j !== i) })}>✕</button>
            </div>
          </div>
        ))}
        <button type="button" className="btn small ghost self-start" onClick={() => up({ custom: [...p.custom, { id: uid(), label: '', date: { m: new Date().getMonth() + 1, d: new Date().getDate() } }] })}>+ Add a personal occasion</button>
      </section>

      <section className="card stack">
        <h3>What they love</h3>
        <ChipPicker options={INTERESTS} value={p.interests} onChange={(interests) => up({ interests })} custom />
        <h3>Their style</h3>
        <ChipPicker options={VIBES} value={p.vibes} onChange={(vibes) => up({ vibes: vibes as Person['vibes'] })} />
        <h3>Gift preferences</h3>
        <TriState label="Practical or emotional gifts?" yes="Practical" no="Emotional" value={p.likes.practical} onChange={(v) => likes('practical', v)} />
        <TriState label="Love personalised things?" yes="Yes, made for them" no="Not really" value={p.likes.personalized} onChange={(v) => likes('personalized', v)} />
        <TriState label="Experiences or things?" yes="Experiences" no="Things" value={p.likes.experiences} onChange={(v) => likes('experiences', v)} />
        <TriState label="Like surprises?" yes="Love them" no="Prefer to know" value={p.likes.surprises} onChange={(v) => likes('surprises', v)} />
        <Field label="Avoid" hint="Things they dislike or already own — we’ll never suggest them.">
          <ChipPicker options={{}} value={p.avoid} onChange={(avoid) => up({ avoid })} custom />
        </Field>
      </section>

      <section className="card stack">
        <h3>Budget & rhythm</h3>
        <div className="row2">
          <Field label={`Usual budget from (${settings.currency})`}><input type="number" inputMode="numeric" min={0} value={p.budget.min} onChange={(e) => up({ budget: { ...p.budget, min: Number(e.target.value) } })} /></Field>
          <Field label={`up to (${settings.currency})`}><input type="number" inputMode="numeric" min={0} value={p.budget.max} onChange={(e) => up({ budget: { ...p.budget, max: Number(e.target.value) } })} /></Field>
        </div>
        <Field label="Just-because gifts" hint="We’ll nudge you gently when it’s been a while.">
          <select value={p.cadence} onChange={(e) => up({ cadence: Number(e.target.value) })}>
            {CADENCE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
      </section>

      <div className="sticky-actions">
        <button type="button" className="btn ghost" onClick={() => history.back()}>Cancel</button>
        <button className="btn" disabled={!valid}>{existing ? 'Save changes' : `Save ${p.name.trim().split(' ')[0] || 'person'}`}</button>
      </div>
    </form>
  );
}

function TriState({ label, yes, no, value, onChange }: { label: string; yes: string; no: string; value?: boolean; onChange: (v: boolean | undefined) => void }) {
  return (
    <div className="tri">
      <span>{label}</span>
      <div className="chips">
        <Chip small on={value === true} onClick={() => onChange(value === true ? undefined : true)}>{yes}</Chip>
        <Chip small on={value === false} onClick={() => onChange(value === false ? undefined : false)}>{no}</Chip>
      </div>
    </div>
  );
}

export function MonthDayInput({ value, onChange, noYear }: { value?: MonthDay; onChange: (v: MonthDay | undefined) => void; noYear?: boolean }) {
  const days = value ? new Date(2024, value.m, 0).getDate() : 31;
  return (
    <div className="mdi">
      <select aria-label="Day" value={value?.d ?? ''} onChange={(e) => onChange(e.target.value ? { m: value?.m ?? 1, d: Number(e.target.value), y: value?.y } : undefined)}>
        <option value="">Day</option>
        {Array.from({ length: days }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
      <select aria-label="Month" value={value?.m ?? ''} onChange={(e) => {
        if (!e.target.value) return onChange(undefined);
        const m = Number(e.target.value), max = new Date(2024, m, 0).getDate();
        onChange({ m, d: Math.min(value?.d ?? 1, max), y: value?.y });
      }}>
        <option value="">Month</option>
        {MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
      </select>
      {!noYear && (
        <input aria-label="Year" type="number" inputMode="numeric" placeholder="Year" min={1900} max={new Date().getFullYear()} value={value?.y ?? ''} disabled={!value}
          onChange={(e) => value && onChange({ ...value, y: e.target.value ? Number(e.target.value) : undefined })} />
      )}
    </div>
  );
}

const EXAMPLES = [
  'My wife Sara, 25, loves cute things, flowers and jewelry. Birthday 27 Dec, budget Rs 10k. She mentioned wanting a gold bracelet.',
  'Ammi lives in Karachi, loves perfume, chai and reading. Very traditional. Birthday 12 March. No gadgets. Eid gifts too.',
  'My best friend Bilal is into cricket, gaming and coffee. Birthday next week, budget 5,000-8,000. Hates mugs.',
];

/** Describe someone the way you'd tell a friend — the form fills itself in. */
function MagicFill({ onApply }: { onApply: (d: Partial<Person>) => void }) {
  const [text, setText] = useState('');
  const [got, setGot] = useState<string[] | null>(null);
  const [ex] = useState(() => EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)]);
  const run = () => {
    const { patch, understood } = describe(text);
    onApply(patch);
    setGot(understood);
  };
  return (
    <section className="card magic stack">
      <div>
        <p className="eyebrow">✨ The fast way</p>
        <h3>Tell us about them, like you’d tell a friend</h3>
      </div>
      <textarea rows={3} value={text} onChange={(e) => { setText(e.target.value); setGot(null); }} placeholder={ex}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); } }} />
      <div className="inline wrap">
        <button type="button" className="btn" disabled={text.trim().length < 4} onClick={run}>Fill in the profile</button>
        {!text && <button type="button" className="link" onClick={() => setText(ex)}>Try the example</button>}
      </div>
      {got && (got.length
        ? <div className="understood"><span className="muted">We understood:</span>{got.map((g) => <span key={g} className="tag got">{g}</span>)}<span className="hint">Check the details below, then save.</span></div>
        : <p className="hint">We couldn’t pick much out of that. Try mentioning who they are, a date, what they love and a budget.</p>)}
    </section>
  );
}
