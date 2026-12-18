import { useMemo, useState } from 'react';
import { Avatar, Chip, Field, toast } from '../components/ui';
import { GiftCard, GiveSheet, MessageSheet } from '../components/gift';
import { byId, VIBES } from '../data/gifts';
import { bundle, recommend } from '../lib/engine';
import { friendly, fromUsd, money, range } from '../lib/money';
import { fmtDate, inDays, occasionsFor } from '../lib/dates';
import { firstName } from '../lib/insights';
import { href, useRoute } from '../lib/router';
import { actions, useStore } from '../store';

export default function Finder() {
  const { query } = useRoute();
  const { people } = useStore();
  const [pid, setPid] = useState(() => (people.some((p) => p.id === query.get('p')) ? query.get('p')! : people[0]?.id));

  if (!people.length) return (
    <div className="empty">
      <span>✦</span><h3>Who are we shopping for?</h3>
      <p className="muted">Add someone first — ideas get sharper the more you tell us about them.</p>
      <a className="btn" href={href('/people/new')}>Add a person</a>
    </div>
  );

  return (
    <div className="stack">
      <div className="page-head"><div><p className="eyebrow">Find a gift</p><h1>Who is it for?</h1></div></div>
      <div className="picker" role="listbox" aria-label="Choose a person">
        {people.map((p) => (
          <button key={p.id} role="option" aria-selected={p.id === pid} className={`pick${p.id === pid ? ' on' : ''}`} onClick={() => setPid(p.id)}>
            <Avatar person={p} size={48} /><span>{firstName(p)}</span>
          </button>
        ))}
      </div>
      {pid && <Results key={pid} pid={pid} initialOccasion={query.get('p') === pid ? query.get('o') ?? undefined : undefined} />}
    </div>
  );
}

function Results({ pid, initialOccasion }: { pid: string; initialOccasion?: string }) {
  const { people, history, shortlist, settings } = useStore();
  const p = people.find((x) => x.id === pid)!;
  const today = useMemo(() => new Date(), []);
  const occs = occasionsFor(p, today).filter((o) => o.days <= 120);
  const [occKey, setOccKey] = useState(() => (initialOccasion && occs.some((o) => o.key === initialOccasion) ? initialOccasion : occs[0]?.days <= 30 ? occs[0].key : ''));
  const [budget, setBudget] = useState(p.budget);
  const [mood, setMood] = useState('');
  const [shown, setShown] = useState(8);
  const [give, setGive] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const occasion = occs.find((o) => o.key === occKey);

  const { suggestions, skippedGiven } = useMemo(
    () => recommend(p, { occasion, budget, currency: settings.currency, history, today, mood: mood || undefined }),
    [p, occasion, budget, settings.currency, history, today, mood],
  );
  const list = suggestions.slice(0, shown);
  const set = useMemo(() => bundle(suggestions, { budget, currency: settings.currency, occasion }), [suggestions, budget, settings.currency, occasion]);
  const what = occasion ? (occasion.kind === 'birthday' ? `${firstName(p)}’s birthday` : occasion.label) : 'a just-because surprise';

  return (
    <>
      <section className="card stack filters">
        <Field label="The occasion">
          <div className="chips">
            {occs.map((o) => (
              <Chip key={o.key} on={o.key === occKey} onClick={() => setOccKey(o.key)}>{o.emoji} {o.label} · {o.days <= 1 ? inDays(o.days) : fmtDate(o.date)}</Chip>
            ))}
            <Chip on={!occKey} onClick={() => setOccKey('')}>🎁 Just because</Chip>
          </div>
        </Field>
        <div className="row2">
          <Field label={`Budget (${settings.currency})`}>
            <div className="inline">
              <input type="number" inputMode="numeric" min={0} value={budget.min} onChange={(e) => setBudget({ ...budget, min: Number(e.target.value) })} aria-label="Minimum budget" />
              <span className="muted">to</span>
              <input type="number" inputMode="numeric" min={0} value={budget.max} onChange={(e) => setBudget({ ...budget, max: Number(e.target.value) })} aria-label="Maximum budget" />
            </div>
          </Field>
          <Field label="In the mood for">
            <select value={mood} onChange={(e) => setMood(e.target.value)}>
              <option value="">Anything that fits</option>
              {Object.entries(VIBES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
      </section>

      <div className="results-head">
        <h2>{suggestions.length ? `Ideas for ${what}` : 'No ideas match yet'}</h2>
        <p className="muted">
          {suggestions.length ? `Best ${list.length} of ${suggestions.length}, ranked for ${firstName(p)}.` : 'Try widening the budget or clearing the mood filter.'}
          {skippedGiven > 0 && ` Skipped ${skippedGiven} you’ve already given.`}
        </p>
      </div>

      {set && (
        <section className="bundle">
          <div className="bundle-art" aria-hidden><span>{set.main.concept.emoji}</span><span>{set.addon.concept.emoji}</span><span>💌</span></div>
          <div className="bundle-body">
            <p className="eyebrow light">Our top pick · make it a moment</p>
            <h3>{set.main.concept.name} + {set.addon.concept.name.charAt(0).toLowerCase() + set.addon.concept.name.slice(1)} + a handwritten note</h3>
            <p className="bundle-why">{set.main.reasons[0] ? `${set.main.reasons[0]}. ` : ''}{set.addon.concept.blurb}</p>
            <p className="bundle-price">{set.over ? `From about ${money(friendly(fromUsd(set.usd[0], settings.currency), settings.currency), settings.currency)} together · a little over budget` : `About ${range(set.usd, settings.currency)} together`} <span className="trust idea">typical prices</span></p>
            <div className="hero-actions">
              <button className="btn light small" onClick={() => {
                for (const c of [set.main.concept, set.addon.concept]) if (!shortlist.some((x) => x.personId === p.id && x.conceptId === c.id)) actions.toggleShortlist(p.id, c.id);
                toast(`Both saved to ${firstName(p)}’s shortlist ♥`);
              }}>Save both</button>
              <button className="btn ghost light small" onClick={() => setNote(set.main.concept.name)}>Write the note</button>
            </div>
          </div>
        </section>
      )}

      <div className="gift-grid">
        {list.map((s) => (
          <GiftCard key={s.concept.id} s={s} concept={s.concept} person={p}
            shortItem={shortlist.find((x) => x.personId === p.id && x.conceptId === s.concept.id)}
            onGive={() => setGive(s.concept.id)} onMessage={() => setNote(s.concept.name)} />
        ))}
      </div>
      {shown < suggestions.length && <button className="btn ghost self-center" onClick={() => setShown((n) => n + 8)}>Show more ideas</button>}

      <p className="hint center trust-note">
        Ideas come with typical price ranges, not live prices. “Find it” opens real shop searches; save a listing you’ve checked to mark it verified. We never invent stock, reviews or prices.
      </p>

      {give && <GiveSheet key={give} open onClose={() => setGive(null)} person={p} concept={byId.get(give)} occasion={occasion} />}
      {note && <MessageSheet open onClose={() => setNote(null)} person={p} occasion={occasion} gift={note} />}
    </>
  );
}
