// Composants partagés, réutilisables sur tous les écrans.
import type { ReactNode } from 'react';
import type { DataMeta, Result, Team } from '../types';
import { IconStar } from './icons';

/** Source et date du jeu de données réel affiché, jamais de mélange avec du fictif. */
export function DataBadge({ meta }: { meta: DataMeta }) {
  const date = new Date(meta.updatedAt);
  const label = Number.isNaN(date.getTime())
    ? meta.updatedAt
    : date.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" /> Source : {meta.source} · Mis à jour le {label}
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
    <button type="button" aria-label={label} aria-pressed={active}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }}
      onKeyDown={(e) => e.stopPropagation()}
      className="tap inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      style={{ background: active ? 'var(--accent-soft)' : 'var(--glass)', color: active ? 'var(--accent)' : 'var(--muted)', border: '1px solid var(--border)' }}>
      <IconStar size={21} filled={active} />
    </button>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 mt-6 text-lg font-bold tracking-tight">{children}</h2>;
}

/** Coup d'envoi ISO → date/heure locale lisible ; absent → « Non disponible ». */
export function formatKickoff(kickoff: string | null): string {
  if (!kickoff) return 'Horaire non disponible';
  const date = new Date(kickoff);
  if (Number.isNaN(date.getTime())) return kickoff;
  return date.toLocaleString('fr-FR', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

/** Valeur de stat : null → « Non disponible », jamais un chiffre inventé. */
export function fmt(value: number | null, digits = 2, suffix = ''): string {
  if (value === null || value === undefined) return 'Non disponible';
  return value.toFixed(digits).replace('.', ',') + suffix;
}
