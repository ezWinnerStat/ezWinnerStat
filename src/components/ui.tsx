// Composants partagés, réutilisables sur tous les écrans.
import type { ReactNode } from 'react';
import type { Result, Team } from '../types';

export function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
      ⚠️ Données de démonstration
    </span>
  );
}

export function TeamBadge({ team, size = 40 }: { team: Team; size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: team.color, fontSize: size * 0.32, textShadow: '0 1px 2px rgba(0,0,0,.45)' }}>
      {team.short.slice(0, 3)}
    </span>
  );
}

export function FormDots({ results }: { results: Result[] }) {
  const color = (r: Result) => (r === 'V' ? 'var(--good)' : r === 'D' ? 'var(--bad)' : 'var(--draw)');
  return (
    <span className="inline-flex shrink-0 gap-0.5" aria-label={`Forme : ${results.join(', ')}`}>
      {results.map((r, i) => (
        <span key={i} className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-[10px] font-bold text-white"
          style={{ background: color(r) }}>{r}</span>
      ))}
    </span>
  );
}

export function StarButton({ active, onToggle, label }: { active: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }}
      className="tap inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl"
      style={{ background: active ? 'var(--accent-soft)' : 'var(--glass)', color: active ? 'var(--accent)' : 'var(--muted)', border: '1px solid var(--border)' }}>
      {active ? '★' : '☆'}
    </button>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 mt-6 text-lg font-bold tracking-tight">{children}</h2>;
}

/** Valeur de stat : null → « Non disponible », jamais un chiffre inventé. */
export function fmt(value: number | null, digits = 2, suffix = ''): string {
  if (value === null || value === undefined) return 'Non disponible';
  return value.toFixed(digits).replace('.', ',') + suffix;
}
