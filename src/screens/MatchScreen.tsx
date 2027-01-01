// Écran Match : comparaison des 2 équipes sur les 10 stats de Dawells.
// Barres comparatives, définitions en une ligne, contexte, indication honnête.
import type { Match, Team } from '../types';
import { STAT_DEFS, type StatDef } from '../data/statDefs';
import { DemoBadge, FormDots, StarButton, TeamBadge, fmt } from '../components/ui';

interface Props {
  match: Match;
  home: Team;
  away: Team;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  go: (hash: string) => void;
}

/** Part de barre 0-100 pour chaque côté. lowerBetter inverse le sens. */
function shares(def: StatDef, a: number | null, b: number | null): [number, number] {
  if (a === null || b === null || a + b === 0) return [0, 0];
  const [x, y] = def.lowerBetter ? [1 / Math.max(a, 0.01), 1 / Math.max(b, 0.01)] : [a, b];
  return [(x / (x + y)) * 100, (y / (x + y)) * 100];
}

function betterSide(def: StatDef, a: number | null, b: number | null): 0 | 1 | -1 {
  if (a === null || b === null || a === b) return -1;
  const homeBetter = def.lowerBetter ? a < b : a > b;
  return homeBetter ? 0 : 1;
}

export default function MatchScreen({ match, home, away, favorites, toggleFavorite, go }: Props) {
  // Indication : nombre de catégories où chaque équipe mène. Pas une promesse.
  let homeLeads = 0, awayLeads = 0;
  for (const def of STAT_DEFS) {
    const side = betterSide(def, home.stats[def.key], away.stats[def.key]);
    if (side === 0) homeLeads++;
    if (side === 1) awayLeads++;
  }
  const leader = homeLeads === awayLeads ? null : homeLeads > awayLeads ? home : away;

  return (
    <div className="screen-in">
      <button type="button" onClick={() => go('#/')} className="tap mb-4 font-semibold" style={{ color: 'var(--accent)' }}>← Matchs</button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>{match.league} · {match.kickoff}</p>
        <DemoBadge />
      </div>

      <div className="glass mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-4">
        {[home, away].map((t, i) => (
          <div key={t.id} className={`flex flex-col items-center gap-2 text-center ${i === 1 ? 'order-3' : ''}`}>
            <TeamBadge team={t} size={56} />
            <button type="button" className="tap font-bold leading-tight" onClick={() => go(`#/equipe/${t.id}`)}>{t.name}</button>
            <FormDots results={t.form.slice(0, 5).map((f) => f.result)} />
            <StarButton active={favorites.includes(t.id)} onToggle={() => toggleFavorite(t.id)}
              label={favorites.includes(t.id) ? `Retirer ${t.name} des favoris` : `Ajouter ${t.name} aux favoris`} />
          </div>
        ))}
        <span className="order-2 text-xl font-extrabold" style={{ color: 'var(--muted)' }}>VS</span>
      </div>

      <div className="glass mt-3 p-4" role="note">
        <p className="font-bold">🧭 Indication, pas une promesse</p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          {leader
            ? `${leader.name} mène dans ${Math.max(homeLeads, awayLeads)} catégories statistiques contre ${Math.min(homeLeads, awayLeads)} sur les moyennes récentes. `
            : `Les deux équipes se partagent les catégories statistiques (${homeLeads} partout). `}
          Ça décrit des tendances, ça ne promet aucun vainqueur : un match se joue aussi sur le contexte ci-dessous.
        </p>
      </div>

      <h2 className="mb-3 mt-6 text-lg font-bold">Les 10 stats, par priorité</h2>
      <div className="glass divide-y p-2" style={{ borderColor: 'var(--border)' }}>
        {STAT_DEFS.map((def) => {
          const a = home.stats[def.key], b = away.stats[def.key];
          const [sa, sb] = shares(def, a, b);
          const side = betterSide(def, a, b);
          const missing = a === null || b === null;
          return (
            <div key={def.key} className="px-2 py-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`w-20 shrink-0 font-bold tabular-nums ${a === null ? 'text-sm' : ''}`} style={{ color: side === 0 ? 'var(--accent)' : undefined }}>
                  {fmt(a, def.digits, def.suffix)}
                </span>
                <span className="min-w-0 flex-1 text-center">
                  <span className="block font-semibold leading-tight">{def.label}</span>
                  <span className="block text-xs leading-snug" style={{ color: 'var(--muted)' }}>{def.hint}</span>
                </span>
                <span className={`w-20 shrink-0 text-right font-bold tabular-nums ${b === null ? 'text-sm' : ''}`} style={{ color: side === 1 ? 'var(--accent)' : undefined }}>
                  {fmt(b, def.digits, def.suffix)}
                </span>
              </div>
              {missing ? (
                <p className="mt-1 text-center text-xs" style={{ color: 'var(--muted)' }}>Stat incomplète : pas de comparaison inventée.</p>
              ) : (
                <div className="mt-2 flex gap-1" aria-hidden>
                  <div className="flex h-2 flex-1 justify-end overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
                    <div className="bar-fill h-full rounded-full" style={{ width: `${sa}%`, background: side === 0 ? 'var(--accent)' : 'var(--draw)' }} />
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
                    <div className="bar-fill h-full rounded-full" style={{ width: `${sb}%`, background: side === 1 ? 'var(--accent)' : 'var(--draw)' }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="mb-3 mt-6 text-lg font-bold">Contexte du match</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {[{ t: home, c: match.context.home }, { t: away, c: match.context.away }].map(({ t, c }) => (
          <div key={t.id} className="glass p-4">
            <p className="mb-2 flex items-center gap-2 font-bold"><TeamBadge team={t} size={28} /> {t.name}</p>
            <ul className="space-y-1.5 text-sm" style={{ color: 'var(--muted)' }}>
              <li>🏟️ {c.venue}</li>
              <li>🔋 Fatigue : {c.fatigue}</li>
              <li>🩹 Blessures : {c.injuries.length ? c.injuries.join(', ') : 'aucune signalée'}</li>
              <li>🟥 Suspensions : {c.suspensions.length ? c.suspensions.join(', ') : 'aucune'}</li>
              <li>📈 Adversaires récents : {t.form.slice(0, 5).map((f) => `${f.opponent} (${f.opponentLevel.toLowerCase()})`).join(', ')}</li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
