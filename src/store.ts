import { useSyncExternalStore } from 'react';
import type { AppState, GiftRecord, Listing, Person, Settings, ShortlistItem } from './types';

const KEY = 'gift-finder:v1';

export const uid = () =>
  globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);

export const DEFAULT_SETTINGS: Settings = { currency: 'PKR', region: 'PK', reminders: [30, 14, 7, 2], notify: false, horizon: 60 };

const empty = (): AppState => ({ v: 1, people: [], history: [], shortlist: [], settings: DEFAULT_SETTINGS, notified: [] });

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const s = JSON.parse(raw) as AppState;
    return { ...empty(), ...s, settings: { ...DEFAULT_SETTINGS, ...s.settings } };
  } catch {
    return empty();
  }
}

let state: AppState = typeof localStorage === 'undefined' ? empty() : load();
const subs = new Set<() => void>();

function set(fn: (s: AppState) => AppState) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or private mode */ }
  subs.forEach((f) => f());
}

// Keep tabs in sync.
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (e.key === KEY) { state = load(); subs.forEach((f) => f()); }
});

export const useStore = () =>
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);

export const getState = () => state;

const today = () => new Date().toISOString().slice(0, 10);

export const actions = {
  savePerson(p: Person) {
    set((s) => ({ ...s, people: s.people.some((x) => x.id === p.id) ? s.people.map((x) => (x.id === p.id ? p : x)) : [...s.people, p] }));
  },
  patchPerson(id: string, patch: Partial<Person>) {
    set((s) => ({ ...s, people: s.people.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  removePerson(id: string) {
    set((s) => ({
      ...s,
      people: s.people.filter((x) => x.id !== id),
      history: s.history.filter((x) => x.personId !== id),
      shortlist: s.shortlist.filter((x) => x.personId !== id),
    }));
  },
  addWhisper(personId: string, text: string) {
    const p = state.people.find((x) => x.id === personId);
    if (p && text.trim()) actions.patchPerson(personId, { whispers: [{ id: uid(), text: text.trim(), at: today() }, ...p.whispers] });
  },
  toggleShortlist(personId: string, conceptId: string) {
    set((s) => {
      const has = s.shortlist.find((x) => x.personId === personId && x.conceptId === conceptId);
      return { ...s, shortlist: has ? s.shortlist.filter((x) => x !== has) : [{ id: uid(), personId, conceptId, addedAt: today() }, ...s.shortlist] };
    });
  },
  /** Save a real product; tapping again on the same product removes it. */
  shortlistProduct(personId: string, conceptId: string, listing: Listing): boolean {
    let saved = false;
    set((s) => {
      const same = s.shortlist.find((x) => x.personId === personId && x.listing?.url === listing.url);
      if (same) return { ...s, shortlist: s.shortlist.filter((x) => x !== same) };
      saved = true;
      return { ...s, shortlist: [{ id: uid(), personId, conceptId, addedAt: today(), listing }, ...s.shortlist] };
    });
    return saved;
  },
  patchShortlist(id: string, patch: Partial<ShortlistItem>) {
    set((s) => ({ ...s, shortlist: s.shortlist.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  dismiss(personId: string, conceptId: string) {
    const p = state.people.find((x) => x.id === personId);
    if (p) actions.patchPerson(personId, { dismissed: [...p.dismissed, conceptId] });
  },
  logGift(g: Omit<GiftRecord, 'id'>) {
    set((s) => ({
      ...s,
      history: [{ ...g, id: uid() }, ...s.history],
      // Giving it removes it from the shortlist.
      shortlist: s.shortlist.filter((x) => !(x.personId === g.personId && x.conceptId === g.conceptId)),
    }));
  },
  patchGift(id: string, patch: Partial<GiftRecord>) {
    set((s) => ({ ...s, history: s.history.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  removeGift(id: string) {
    set((s) => ({ ...s, history: s.history.filter((x) => x.id !== id) }));
  },
  settings(patch: Partial<Settings>) {
    set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  },
  markNotified(keys: string[]) {
    set((s) => ({ ...s, notified: [...new Set([...s.notified, ...keys])].slice(-300) }));
  },
  replace(next: AppState) {
    set(() => ({ ...empty(), ...next, settings: { ...DEFAULT_SETTINGS, ...next.settings } }));
  },
  merge(extra: Pick<AppState, 'people' | 'history'>) {
    set((s) => ({ ...s, people: [...s.people, ...extra.people], history: [...s.history, ...extra.history] }));
  },
  reset() {
    set(() => empty());
  },
};

export function newPerson(): Person {
  return {
    id: uid(), name: '', relation: 'friend', pronoun: 'they', holidays: [], custom: [], interests: [], vibes: [], avoid: [],
    likes: {}, budget: { min: 3000, max: 10000 }, cadence: 0, whispers: [], dismissed: [], createdAt: today(),
  };
}
