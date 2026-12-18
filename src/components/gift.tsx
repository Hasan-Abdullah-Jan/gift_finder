import { useState } from 'react';
import type { Concept } from '../data/gifts';
import { shopLinks, type Suggestion } from '../lib/engine';
import { daysBetween, fmtDate, inDays, isoDate, parseIso, stage, type Occasion } from '../lib/dates';
import { messages, TONES, type Tone } from '../lib/messages';
import { money, range } from '../lib/money';
import { cardUrl, themeFor } from '../lib/card';
import { firstName } from '../lib/insights';
import { actions, useStore } from '../store';
import type { Listing, Person, Reaction, ShortlistItem } from '../types';
import { Chip, Field, Sheet, toast } from './ui';

export function OccasionPill({ o }: { o: Occasion }) {
  const s = stage(o.days);
  return <span className={`pill ${s.tone}`}>{s.label}</span>;
}

export function Countdown({ days }: { days: number }) {
  return (
    <div className="countdown">
      <strong>{days === 0 ? '🎉' : days}</strong>
      <span>{days === 0 ? 'today' : days === 1 ? 'day' : 'days'}</span>
    </div>
  );
}

/** Verified only means the user checked a real listing recently — never assumed. */
export function Trust({ listing }: { listing?: Listing }) {
  if (!listing) return <span className="trust idea" title="A gift idea with a typical price range. Check the listing for the real price.">Idea · typical price</span>;
  const age = daysBetween(parseIso(listing.checkedAt), new Date());
  return age <= 14
    ? <span className="trust ok" title="You checked this listing recently">✓ Verified {age === 0 ? 'today' : `${age}d ago`}</span>
    : <span className="trust old" title="Price may have changed">Last checked {fmtDate(parseIso(listing.checkedAt))}</span>;
}

export function GiftCard({ s, concept, person, shortItem, onGive, onMessage, compact }: {
  s?: Suggestion; concept: Concept; person: Person; shortItem?: ShortlistItem;
  onGive: () => void; onMessage: () => void; compact?: boolean;
}) {
  const { settings } = useStore();
  const [shop, setShop] = useState(false);
  const [listingOpen, setListingOpen] = useState(false);
  const saved = !!shortItem;
  return (
    <article className={`gift${s?.whisper ? ' whispered' : ''}`}>
      {shortItem?.listing?.image
        ? <a className="gift-art photo" href={shortItem.listing.url} target="_blank" rel="noopener sponsored"><img src={shortItem.listing.image} alt={shortItem.listing.title ?? concept.name} loading="lazy" /></a>
        : <div className="gift-art" aria-hidden><span>{concept.emoji}</span></div>}
      <div className="gift-body">
        <div className="gift-top">
          <h4 className={shortItem?.listing?.title ? 'clamp2' : ''}>{shortItem?.listing?.title ?? concept.name}</h4>
          <button className={`heart${saved ? ' on' : ''}`} aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
            onClick={() => {
              if (shortItem?.listing?.source) actions.shortlistProduct(person.id, concept.id, shortItem.listing); else actions.toggleShortlist(person.id, concept.id);
              toast(saved ? 'Removed from shortlist' : `Shortlisted for ${firstName(person)} ♥`);
            }}>
            {saved ? '♥' : '♡'}
          </button>
        </div>
        <p className="muted">{concept.blurb}</p>
        <div className="gift-meta">
          <span className="price">{shortItem?.listing ? `${money(shortItem.listing.price, shortItem.listing.currency ?? settings.currency)} · ${shortItem.listing.merchant}` : range(concept.usd, settings.currency)}</span>
          <Trust listing={shortItem?.listing} />
        </div>
        {!compact && s && (
          <ul className="reasons">
            {s.reasons.slice(0, 4).map((r) => <li key={r} className={r.startsWith('You noted') ? 'whisper' : ''}>{r}</li>)}
            {s.warnings.map((w) => <li key={w} className="warn">{w}</li>)}
          </ul>
        )}
        <div className="gift-actions">
          {shortItem?.listing?.source
            ? <a className="btn small" href={shortItem.listing.url} target="_blank" rel="noopener sponsored">Buy on {shortItem.listing.source === 'etsy' ? 'Etsy' : 'eBay'} ↗</a>
            : <button className="btn small" onClick={() => setShop((x) => !x)}>Find it ↗</button>}
          <button className="btn small ghost" onClick={onGive}>Mark as given</button>
          <button className="btn small ghost" onClick={onMessage}>Write a note</button>
          {saved && !shortItem.listing?.source && <button className="btn small ghost" onClick={() => setListingOpen(true)}>{shortItem.listing ? 'Update listing' : 'Add listing'}</button>}
          {!saved && s && (
            <button className="btn small ghost subtle" onClick={() => { actions.dismiss(person.id, concept.id); toast('Got it — we won’t suggest that again'); }}>
              Not for {firstName(person)}
            </button>
          )}
        </div>
        {shop && (
          <div className="shop">
            {shortItem?.listing && <a className="btn small" href={shortItem.listing.url} target="_blank" rel="noreferrer">Your listing</a>}
            {shopLinks(concept, settings.region, person.city).map((l) => (
              <a key={l.label} className="btn small ghost" href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
            ))}
            <span className="hint">Search results from real shops. Prices are set by the seller — check before you buy.</span>
          </div>
        )}
      </div>
      {shortItem && <ListingSheet open={listingOpen} onClose={() => setListingOpen(false)} item={shortItem} currency={settings.currency} />}
    </article>
  );
}

function ListingSheet({ open, onClose, item, currency }: { open: boolean; onClose: () => void; item: ShortlistItem; currency: string }) {
  const [url, setUrl] = useState(item.listing?.url ?? '');
  const [merchant, setMerchant] = useState(item.listing?.merchant ?? '');
  const [price, setPrice] = useState(item.listing ? String(item.listing.price) : '');
  const valid = /^https?:\/\/\S+\.\S+/.test(url) && merchant.trim() && Number(price) > 0;
  return (
    <Sheet open={open} onClose={onClose} title="Save the real listing">
      <p className="muted">Found the exact product? Save it here — we’ll mark it verified and remind you when the price is worth re-checking.</p>
      <Field label="Product link"><input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></Field>
      <div className="row2">
        <Field label="Shop"><input value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="e.g. a local florist" /></Field>
        <Field label={`Price (${currency})`}><input type="number" inputMode="numeric" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
      </div>
      <button className="btn wide" disabled={!valid} onClick={() => {
        actions.patchShortlist(item.id, { listing: { url: url.trim(), merchant: merchant.trim(), price: Number(price), checkedAt: isoDate(new Date()) } });
        toast('Listing saved ✓'); onClose();
      }}>Save as verified today</button>
    </Sheet>
  );
}

export function GiveSheet({ open, onClose, person, concept, occasion, product }: {
  open: boolean; onClose: () => void; person: Person; concept?: Concept; occasion?: Occasion; product?: { title: string; price?: number };
}) {
  const { settings } = useStore();
  const [title, setTitle] = useState(product?.title ?? concept?.name ?? '');
  const [date, setDate] = useState(isoDate(new Date()));
  const [price, setPrice] = useState(product?.price ? String(Math.round(product.price)) : '');
  const [label, setLabel] = useState(occasion?.label ?? 'Just because');
  const [reaction, setReaction] = useState<Reaction | undefined>();
  return (
    <Sheet open={open} onClose={onClose} title={`A gift for ${firstName(person)}`}>
      <Field label="What did you give?"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Silk scarf" autoFocus /></Field>
      <div className="row2">
        <Field label="When"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label={`Spent (${settings.currency}, optional)`}><input type="number" inputMode="numeric" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
      </div>
      <Field label="Occasion"><input value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
      <Field label="How did they like it?" hint="You can add this later — it teaches the recommendations.">
        <div className="chips">
          {(['loved', 'liked', 'meh'] as Reaction[]).map((r) => (
            <Chip key={r} on={reaction === r} onClick={() => setReaction(reaction === r ? undefined : r)}>{REACT[r]}</Chip>
          ))}
        </div>
      </Field>
      <button className="btn wide" disabled={!title.trim() || !date} onClick={() => {
        actions.logGift({ personId: person.id, title: title.trim(), conceptId: concept?.id, date, occasion: label.trim() || undefined, price: Number(price) || undefined, reaction });
        toast('Saved to gift history 🎁'); onClose();
      }}>Save to history</button>
    </Sheet>
  );
}

export const REACT: Record<Reaction, string> = { loved: '😍 Loved it', liked: '🙂 Liked it', meh: '😐 Meh' };

export function MessageSheet({ open, onClose, person, occasion, gift }: {
  open: boolean; onClose: () => void; person: Person; occasion?: Occasion; gift?: string;
}) {
  const [tone, setTone] = useState<Tone>(person.relation === 'partner' ? 'romantic' : ['colleague', 'boss', 'client'].includes(person.relation) ? 'formal' : 'warm');
  const { settings } = useStore();
  const list = messages(person, tone, occasion, gift);
  const copy = async (t: string, done = 'Copied ✓') => { try { await navigator.clipboard.writeText(t); toast(done); } catch { toast('Couldn’t copy — select and copy the text'); } };
  const sendCard = async (msg: string) => {
    const url = cardUrl({ to: firstName(person), from: settings.yourName?.trim() || undefined, msg, emoji: occasion?.emoji ?? '💌', theme: themeFor(occasion?.kind) });
    const text = `I made something for you 💌 ${url}`;
    if (navigator.share) { try { await navigator.share({ title: `A card for ${firstName(person)}`, text: 'I made something for you 💌', url }); return; } catch { /* cancelled */ } }
    copy(text, 'Card link copied. Paste it into any chat 💌');
  };
  return (
    <Sheet open={open} onClose={onClose} title={`A note for ${firstName(person)}`}>
      {occasion && <p className="muted">{occasion.emoji} {occasion.label} · {inDays(occasion.days)}</p>}
      <div className="chips">{TONES.map((t) => <Chip key={t} on={tone === t} onClick={() => setTone(t)}>{t[0].toUpperCase() + t.slice(1)}</Chip>)}</div>
      <div className="notes">
        {list.map((t) => (
          <div className="note" key={t}>
            <p>{t}</p>
            <div className="note-actions">
              <button className="btn small ghost" onClick={() => copy(t)}>Copy</button>
              <a className="btn small ghost" href={`https://wa.me/?text=${encodeURIComponent(t)}`} target="_blank" rel="noreferrer">WhatsApp</a>
              <button className="btn small" onClick={() => sendCard(t)}>Send as a card ✨</button>
              <a className="btn small ghost subtle" href={cardUrl({ to: firstName(person), from: settings.yourName?.trim() || undefined, msg: t, emoji: occasion?.emoji ?? '💌', theme: themeFor(occasion?.kind) })} target="_blank" rel="noreferrer">Preview</a>
            </div>
          </div>
        ))}
      </div>
      <Field label="Sign cards as" hint="Make it yours: add one detail only you would know. Cards open as an animated envelope on any phone.">
        <input value={settings.yourName ?? ''} onChange={(e) => actions.settings({ yourName: e.target.value })} placeholder="Your name" />
      </Field>
    </Sheet>
  );
}
