import { useSyncExternalStore } from 'react';

const sub = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); };

export function useRoute() {
  const hash = useSyncExternalStore(sub, () => location.hash);
  const [path, qs] = hash.replace(/^#\/?/, '').split('?');
  return { parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs) };
}

export const go = (to: string) => { location.hash = to; window.scrollTo({ top: 0 }); };
export const href = (to: string) => `#${to}`;
