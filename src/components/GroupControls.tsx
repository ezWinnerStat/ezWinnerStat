// Sélecteur de regroupement et de tri de l'accueil, choix persisté.
import { useState } from 'react';
import { GROUP_MODES, type GroupMode, type SortMode } from '../lib/grouping';
import { IconChevronDown } from './icons';

const glass = 'border border-white/15 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]';

function usePersisted<T extends string>(key: string, initial: T, allowed: T[]) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key) as T | null;
      return raw && allowed.includes(raw) ? raw : initial;
    } catch { return initial; }
  });
  const set = (v: T) => {
    setValue(v);
    try { localStorage.setItem(key, v); } catch { /* état en mémoire seulement */ }
  };
  return [value, set] as const;
}

export function useGroupPrefs() {
  const [mode, setMode] = usePersisted<GroupMode>('ezwinnerstat:regroupement', 'date', ['date', 'championnat', 'pertinence']);
  const [sort, setSort] = usePersisted<SortMode>('ezwinnerstat:tri', 'heure', ['heure', 'ecart']);
  return { mode, setMode, sort, setSort };
}

export function GroupControls({ mode, setMode, sort, setSort }: ReturnType<typeof useGroupPrefs>) {
  const detail = GROUP_MODES.find((g) => g.value === mode)?.detail;
  return (
    <div className="mb-4 space-y-2" aria-label="Regroupement des matchs">
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Regrouper par">
        {GROUP_MODES.map(({ value, label }) => {
          const active = mode === value;
          return (
            <button key={value} type="button" aria-pressed={active} onClick={() => setMode(value)}
              className={`${active ? 'border border-white bg-white text-black' : `${glass} text-white`} presse min-h-[44px] rounded-full px-2 text-sm font-bold`}>
              {label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="min-w-0 text-[13px] text-white/55">{detail}</p>
        <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Trier dans chaque groupe">
          <span className="mr-1 text-[13px] font-semibold text-white/55">Trier</span>
          {([['heure', 'Heure'], ['ecart', 'Écart']] as [SortMode, string][]).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)}
              className={`${sort === value ? 'bg-white text-black' : `${glass} text-white`} presse min-h-[44px] rounded-full px-3 text-sm font-semibold`}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** En-tête de section pliable, comme un dossier : titre, nombre, chevron. */
export function GroupHeader({ label, detail, count, open, onToggle }: {
  label: string; detail?: string; count: number; open: boolean; onToggle: () => void;
}) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open}
      className="presse flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl px-1 py-1.5 text-left">
      <span className="min-w-0">
        <span className="block truncate text-[16px] font-bold leading-tight tracking-[-0.01em]">{label}</span>
        {detail && <span className="block text-[13px] text-white/50">{detail}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="num rounded-full bg-white/10 px-2.5 py-1 text-[13px] font-bold">{count}</span>
        <span aria-hidden className="inline-flex transition-transform" style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
          <IconChevronDown size={20} className="text-white/60" />
        </span>
      </span>
    </button>
  );
}
