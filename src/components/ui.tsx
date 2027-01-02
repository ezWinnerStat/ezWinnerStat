// Composants partagés, réutilisables sur tous les écrans.
import { useState, type ReactNode } from 'react';
import type { DataMeta, Result, Team } from '../types';
import { IconStar } from './icons';

/** Source et date du jeu de données réel affiché, jamais de mélange avec du fictif. */
export function DataBadge({ meta }: { meta: DataMeta }) {
  const date = new Date(meta.updatedAt);
  const label = Number.isNaN(date.getTime())
    ? meta.updatedAt
    : date.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium leading-tight"
      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" /> Source : {meta.source} · Mis à jour le {label}
    </span>
  );
}

/** Badge des matchs en feu : écart de score marqué, match noté. */
export function FeuBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ background: 'rgba(255,149,0,.16)', color: '#ffb340', border: '1px solid rgba(255,149,0,.45)' }}>
      🔥 Écart marqué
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
  const [bounces, setBounces] = useState(0);
  return (
    <button type="button" aria-label={label} aria-pressed={active}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setBounces((n) => n + 1); onToggle(); }}
      onKeyDown={(e) => e.stopPropagation()}
      className="tap inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      style={{ background: active ? 'var(--accent-soft)' : 'var(--glass)', color: active ? 'var(--accent)' : 'var(--muted)', border: '1px solid var(--border)' }}>
      <span key={bounces} className={bounces ? 'etoile-rebond' : undefined}><IconStar size={21} filled={active} /></span>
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

import { IconAlert } from './icons';
/** Alerte honnêteté : échantillon < 5 matchs et/ou données de plus de 24 h. */
export function DataAlert({ meta, teams = [] }: { meta: DataMeta; teams?: Team[] }) {
  const ageMs = Date.now() - Date.parse(meta.updatedAt);
  const stale = Number.isFinite(ageMs) && ageMs > 24 * 60 * 60 * 1000;
  const low = teams.filter((t) => (t.sampleMatches ?? t.form.length) < 5);
  if (!stale && low.length === 0) return null;
  const date = new Date(meta.updatedAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <div className="glass mt-3 flex gap-3 p-4" role="alert">
      <IconAlert size={22} className="mt-0.5 shrink-0" />
      <div className="text-sm leading-relaxed">
        <p className="font-bold">À lire avec prudence</p>
        {stale && <p style={{ color: 'var(--muted)' }}>Données de plus de 24 h : dernière mise à jour le {date}.</p>}
        {low.map((t) => (
          <p key={t.id} style={{ color: 'var(--muted)' }}>
            {t.name} : moyennes sur {t.sampleMatches ?? t.form.length} match{(t.sampleMatches ?? t.form.length) > 1 ? 's' : ''} seulement, moins de 5.
          </p>
        ))}
      </div>
    </div>
  );
}
