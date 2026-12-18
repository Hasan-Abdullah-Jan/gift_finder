import { useState } from 'react';
import type { Suggestion } from '../lib/engine';
import { firstName } from '../lib/insights';
import { CURRENCIES, fromUsd, money, toUsd } from '../lib/money';
import { SOURCE_LABEL, type Product } from '../lib/products';
import { isoDate } from '../lib/dates';
import { actions, useStore } from '../store';
import type { Person } from '../types';
import { toast } from './ui';

/** Converts a live price into the user's currency, only as a clearly-marked estimate. */
export function approx(p: Pick<Product, 'price' | 'currency'>, to: string) {
  if (p.currency === to || !CURRENCIES[p.currency]) return null;
  return `≈ ${money(fromUsd(toUsd(p.price, p.currency), to), to)}`;
}

export function ProductCard({ prod, s, person, onGive }: { prod: Product; s: Suggestion; person: Person; onGive: (p: Product) => void }) {
  const { shortlist, settings } = useStore();
  const [broken, setBroken] = useState(false);
  const saved = shortlist.some((x) => x.personId === person.id && x.listing?.url === prod.url);
  if (broken) return null; // never show a product without its real photo
  const near = approx(prod, settings.currency);
  return (
    <article className={`product${s.whisper ? ' whispered' : ''}`}>
      <a className="product-img" href={prod.url} target="_blank" rel="noopener sponsored" aria-label={`${prod.title} on ${SOURCE_LABEL[prod.source]}`}>
        <img src={prod.image} alt={prod.title} loading="lazy" onError={() => setBroken(true)} />
        <span className={`src-badge ${prod.source}`}>{SOURCE_LABEL[prod.source]}</span>
      </a>
      <button className={`heart floating${saved ? ' on' : ''}`} aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'} onClick={() => {
        const on = actions.shortlistProduct(person.id, s.concept.id, {
          url: prod.url, merchant: prod.merchant, price: prod.price, currency: prod.currency, title: prod.title, image: prod.image, source: prod.source, checkedAt: isoDate(new Date()),
        });
        toast(on ? `Saved for ${firstName(person)} ♥` : 'Removed from shortlist');
      }}>{saved ? '♥' : '♡'}</button>
      <div className="product-body">
        <p className="product-idea">{s.concept.emoji} {s.concept.name}</p>
        <h4 className="clamp2" title={prod.title}>{prod.title}</h4>
        <p className="product-price"><strong>{money(prod.price, prod.currency)}</strong>{near && <span className="muted"> {near}</span>}</p>
        <p className="product-meta">{prod.merchant}{prod.rating ? ` · ${prod.rating}` : ''}</p>
        {prod.shipping && <p className="product-meta">{prod.shipping}</p>}
        <ul className="reasons">
          {s.reasons.filter((r) => !r.startsWith('Fits your')).slice(0, 2).map((r) => <li key={r} className={r.startsWith('You noted') ? 'whisper' : ''}>{r}</li>)}
          {s.warnings.filter((w) => !w.startsWith('Top of')).map((w) => <li key={w} className="warn">{w}</li>)}
        </ul>
        <div className="product-actions">
          <a className="btn small" href={prod.url} target="_blank" rel="noopener sponsored">Buy on {SOURCE_LABEL[prod.source]} ↗</a>
          <button className="btn small ghost" onClick={() => onGive(prod)}>Given</button>
          <button className="btn small ghost subtle" onClick={() => { actions.dismiss(person.id, s.concept.id); toast('Got it — fewer ideas like this'); }}>Not for {firstName(person)}</button>
        </div>
        <p className="live-note">● Live listing · price checked just now</p>
      </div>
    </article>
  );
}

export const ProductSkeleton = () => (
  <div className="product skeleton" aria-hidden><div className="product-img" /><div className="product-body"><span /><span /><span /></div></div>
);
