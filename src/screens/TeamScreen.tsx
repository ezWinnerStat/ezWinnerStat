// Écran Équipe : forme sur 5 et 10 matchs, stats moyennes, contexte adversaires.
import { useState } from 'react';
import type { DataMeta, Team } from '../types';
import { STAT_DEFS } from '../data/statDefs';
import { DataBadge, FormDots, StarButton, TeamBadge, fmt } from '../components/ui';
import { IconHome, IconPlane } from '../components/icons';

interface Props {
  meta: DataMeta;
  team: Team;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  go: (hash: string) => void;
}

export default function TeamScreen({ meta, team, favorites, toggleFavorite, go }: Props) {
  const [windowSize, setWindowSize] = useState<5 | 10>(5);
  const form = team.form.slice(0, windowSize);
  const wins = form.filter((f) => f.result === 'V').length;
  const draws = form.filter((f) => f.result === 'N').length;
  const losses = form.filter((f) => f.result === 'D').length;
  const goalsFor = form.reduce((s, f) => s + f.scoreFor, 0);
  const goalsAgainst = form.reduce((s, f) => s + f.scoreAgainst, 0);

  return (
    <div className="screen-in">
      <button type="button" onClick={() => go('#/')} className="tap mb-4 font-semibold" style={{ color: 'var(--accent)' }}>← Matchs</button>
      <div className="glass flex items-center gap-3 p-4">
        <TeamBadge team={team} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{team.name}</h1>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>{team.league}</p>
          <div className="mt-2"><FormDots results={team.form.slice(0, 5).map((f) => f.result)} /></div>
        </div>
        <StarButton active={favorites.includes(team.id)} onToggle={() => toggleFavorite(team.id)}
          label={favorites.includes(team.id) ? `Retirer ${team.name} des favoris` : `Ajouter ${team.name} aux favoris`} />
      </div>

      <div className="mt-3"><DataBadge meta={meta} /></div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Forme récente</h2>
        <div className="glass flex rounded-full p-1" role="tablist" aria-label="Fenêtre de forme">
          {([5, 10] as const).map((n) => (
            <button key={n} type="button" role="tab" aria-selected={windowSize === n} onClick={() => setWindowSize(n)}
              className="tap rounded-full px-4 py-1.5 text-sm font-bold"
              style={windowSize === n ? { background: 'var(--accent)', color: 'var(--on-accent)' } : { color: 'var(--muted)' }}>
              {n} matchs
            </button>
          ))}
        </div>
      </div>

      <div className="glass mt-3 grid grid-cols-4 gap-2 p-4 text-center">
        {[
          [`${wins}V ${draws}N ${losses}D`, 'Bilan'],
          [String(goalsFor), 'Buts marqués'],
          [String(goalsAgainst), 'Buts encaissés'],
          [fmt(form.length ? goalsFor / form.length : null, 1), 'Buts / match'],
        ].map(([v, l]) => (
          <div key={l}>
            <p className="text-lg font-extrabold tabular-nums">{v}</p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>{l}</p>
          </div>
        ))}
      </div>

      <div className="glass mt-3 divide-y p-2">
        {form.map((f, i) => (
          <div key={i} className="flex items-center gap-3 px-2 py-2.5">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ background: f.result === 'V' ? 'var(--good)' : f.result === 'D' ? 'var(--bad)' : 'var(--draw)' }}>{f.result}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{f.home ? <IconHome size={17} className="inline" /> : <IconPlane size={17} className="inline" />} {f.opponent}</span>
              <span className="block text-xs" style={{ color: 'var(--muted)' }}>{f.opponentLevel ? `Adversaire de niveau ${f.opponentLevel.toLowerCase()}` : 'Niveau de l’adversaire : non disponible'}</span>
            </span>
            <span className="font-extrabold tabular-nums">{f.scoreFor} – {f.scoreAgainst}</span>
          </div>
        ))}
      </div>

      <h2 className="mb-3 mt-6 text-lg font-bold">Stats moyennes ({team.sampleMatches ?? team.form.length} dernier{(team.sampleMatches ?? team.form.length) > 1 ? 's' : ''} match{(team.sampleMatches ?? team.form.length) > 1 ? 's' : ''})</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {STAT_DEFS.map((def) => (
          <div key={def.key} className="glass p-3">
            <p className="text-xl font-extrabold tabular-nums">{fmt(team.stats[def.key], def.digits, def.suffix)}</p>
            <p className="mt-0.5 text-sm font-semibold leading-tight">{def.label}</p>
            <p className="text-xs leading-snug" style={{ color: 'var(--muted)' }}>{def.hint}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
