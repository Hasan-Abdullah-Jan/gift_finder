import { useEffect, useMemo, useState } from 'react';
import { Avatar, Chip, Field, toast } from '../components/ui';
import { GiftCard, GiveSheet, MessageSheet } from '../components/gift';
import { ProductCard, ProductSkeleton } from '../components/product';
import { byId, VIBES } from '../data/gifts';
import { bundle, recommend } from '../lib/engine';
import { friendly, fromUsd, money, range, toUsd } from '../lib/money';
import { isProduct, mix, useLiveProducts, type Product } from '../lib/products';
import type { Suggestion } from '../lib/engine';
import type { Person } from '../types';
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
  const [gave, setGave] = useState<{ conceptId: string; product: Product } | null>(null);
  const [batches, setBatches] = useState(1);
  const occasion = occs.find((o) => o.key === occKey);

  const { suggestions, skippedGiven } = useMemo(
    () => recommend(p, { occasion, budget, currency: settings.currency, history, today, mood: mood || undefined }),
    [p, occasion, budget, settings.currency, history, today, mood],
  );
  const list = suggestions.slice(0, shown);
  const set = useMemo(() => bundle(suggestions, { budget, currency: settings.currency, occasion }), [suggestions, budget, settings.currency, occasion]);
  // Live products: real listings for the best-matching ideas that can be ordered online.
  const productIdeas = suggestions.filter((x) => isProduct(x.concept));
  const typed = useDebounced(budget, 600);
  const usd = useMemo(() => ({ min: toUsd(typed.min, settings.currency), max: toUsd(typed.max, settings.currency) }), [typed, settings.currency]);
  const first = useLiveProducts(productIdeas.slice(0, BATCH).map((x) => x.concept), usd, settings.region);
  const liveMode = first.status === 'loading' || first.status === 'ready';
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

      {liveMode ? (
        <>
          <div className="results-head">
            <h2>{suggestions.length ? `Gifts for ${what}` : 'No gifts match yet'}</h2>
            <p className="muted">
              Real products you can buy now, picked for {firstName(p)} and priced for your budget.
              {skippedGiven > 0 && ` Skipped ${skippedGiven} kind${skippedGiven > 1 ? 's' : ''} of gift you’ve already given.`}
            </p>
          </div>
          {Array.from({ length: batches }, (_, i) => (
            <ProductBatch key={`${i}:${typed.min}:${typed.max}:${mood}:${occKey}`} ideas={productIdeas.slice(i * BATCH, (i + 1) * BATCH)} usd={usd} person={p}
              onGive={(conceptId, product) => setGave({ conceptId, product })} />
          ))}
          {batches * BATCH < productIdeas.length && first.status === 'ready' && (
            <button className="btn ghost self-center" onClick={() => setBatches((n) => n + 1)}>Show more gifts</button>
          )}
          <p className="hint center trust-note">
            Every product is a live listing from Etsy or eBay: real photo, real price, direct link to buy. eBay items are new, ship to your country and come from sellers rated 98%+.
            Prices shown in other currencies are converted roughly. The final price is on the shop’s page.
          </p>
        </>
      ) : (
        <>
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

          {first.status === 'error' && <p className="hint center">Live products couldn’t load just now. Showing gift ideas instead.</p>}
        </>
      )}

      {give && <GiveSheet key={give} open onClose={() => setGive(null)} person={p} concept={byId.get(give)} occasion={occasion} />}
      {gave && <GiveSheet key={gave.product.id} open onClose={() => setGave(null)} person={p} concept={byId.get(gave.conceptId)} occasion={occasion}
        product={{ title: gave.product.title, price: fromUsd(toUsd(gave.product.price, gave.product.currency), settings.currency) }} />}
      {note && <MessageSheet open onClose={() => setNote(null)} person={p} occasion={occasion} gift={note} />}
    </>
  );
}

const BATCH = 6;

function ProductBatch({ ideas, usd, person, onGive }: { ideas: Suggestion[]; usd: { min: number; max: number }; person: Person; onGive: (conceptId: string, p: Product) => void }) {
  const { settings } = useStore();
  const live = useLiveProducts(ideas.map((x) => x.concept), usd, settings.region);
  if (live.status === 'loading') return <div className="product-grid">{Array.from({ length: 6 }, (_, i) => <ProductSkeleton key={i} />)}</div>;
  const items = ideas.flatMap((s) => mix(live.results[s.concept.id], 2).map((prod) => ({ s, prod })));
  if (!items.length) return <p className="muted center">No live listings in this price range for these ideas. Try widening the budget.</p>;
  return (
    <div className="product-grid">
      {items.map(({ s, prod }) => <ProductCard key={prod.id} prod={prod} s={s} person={person} onGive={(x) => onGive(s.concept.id, x)} />)}
    </div>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
