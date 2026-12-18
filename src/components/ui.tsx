import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Person } from '../types';

const PALETTES = [
  ['#f3c6b8', '#b0567a'], ['#f6dfae', '#c0773e'], ['#cfe3d0', '#4f8a6b'], ['#d6d3f2', '#6a5bb8'],
  ['#f2cfe0', '#a2477a'], ['#cde4ee', '#3c7b9c'], ['#efd9c4', '#8a5a3c'],
];
const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

export function Avatar({ person, size = 48, ring }: { person: Pick<Person, 'name' | 'id'>; size?: number; ring?: number }) {
  const [a, b] = PALETTES[hash(person.id + person.name) % PALETTES.length];
  const initials = person.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?';
  const r = size / 2 + 4, c = 2 * Math.PI * (r - 2);
  return (
    <span className="avatar" style={{ width: size + 8, height: size + 8 }}>
      {ring !== undefined && (
        <svg width={size + 8} height={size + 8} className="avatar-ring" aria-hidden>
          <circle cx={r} cy={r} r={r - 2} className="ring-bg" />
          <circle cx={r} cy={r} r={r - 2} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - ring)}
            style={{ stroke: ring >= 1 ? 'var(--gold)' : 'var(--plum)' }} />
        </svg>
      )}
      <span className="avatar-face" style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, ${a}, ${b})` }}>
        {initials}
      </span>
    </span>
  );
}

export function Chip({ on, onClick, children, small }: { on?: boolean; onClick?: () => void; children: ReactNode; small?: boolean }) {
  return (
    <button type="button" className={`chip${on ? ' on' : ''}${small ? ' small' : ''}`} onClick={onClick} aria-pressed={on}>
      {children}
    </button>
  );
}

export function ChipPicker({ options, value, onChange, custom }: {
  options: Record<string, string>; value: string[]; onChange: (v: string[]) => void; custom?: boolean;
}) {
  const [extra, setExtra] = useState('');
  const toggle = (k: string) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  const extras = value.filter((v) => !(v in options));
  const add = () => { const t = extra.trim().toLowerCase(); if (t && !value.includes(t)) onChange([...value, t]); setExtra(''); };
  return (
    <div className="chips">
      {Object.entries(options).map(([k, l]) => <Chip key={k} on={value.includes(k)} onClick={() => toggle(k)}>{l}</Chip>)}
      {extras.map((k) => <Chip key={k} on onClick={() => toggle(k)}>{k} ✕</Chip>)}
      {custom && (
        <input className="chip-input" placeholder="+ add your own" value={extra} onChange={(e) => setExtra(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} onBlur={add} />
      )}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && (
        <div className="sheet-body">
          <header className="sheet-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></header>
          {children}
        </div>
      )}
    </dialog>
  );
}

let toastFn: (m: string) => void = () => {};
export const toast = (m: string) => toastFn(m);
export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let t: number;
    toastFn = (m) => { setMsg(m); clearTimeout(t); t = window.setTimeout(() => setMsg(null), 2600); };
  }, []);
  return <div className={`toast${msg ? ' show' : ''}`} role="status">{msg}</div>;
}

export const Bar = ({ value }: { value: number }) => <span className="bar"><span style={{ width: `${value}%` }} /></span>;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>;
}
