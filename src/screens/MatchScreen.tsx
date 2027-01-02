// Écran Match : comparaison des 2 équipes sur les 10 stats de Dawells.
// Barres comparatives, définitions en une ligne, contexte, indication honnête.
import type { DataMeta, Match, Team } from '../types';
import { STAT_DEFS, type StatDef } from '../data/statDefs';
import { DataBadge, FormDots, StarButton, TeamBadge, fmt, formatKickoff } from '../components/ui';

interface Props {
  meta: DataMeta;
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

export default function MatchScreen({ meta, match, home, away, favorites, toggleFavorite, go }: Props) {
  // Indication pondérée : le rang 1 vaut 10 points, le rang 10 vaut 1 point.
  // Les lignes « pour / contre » d'un même rang se partagent ses points.
  let homeScore = 0, awayScore = 0, compared = 0;
  for (const def of STAT_DEFS) {
    const x = home.stats[def.key], y = away.stats[def.key];
    if (x === null || y === null) continue;
    const weight = (11 - def.rank) / STAT_DEFS.filter((d) => d.rank === def.rank).length;
    compared += weight;
    const side = betterSide(def, x, y);
    if (side === 0) homeScore += weight;
    else if (side === 1) awayScore += weight;
    else { homeScore += weight / 2; awayScore += weight / 2; }
  }
  const leader = homeScore === awayScore ? null : homeScore > awayScore ? home : away;
  const pts = (n: number) => String(n).replace('.', ',');
  const groups = [...new Set(STAT_DEFS.map((d) => d.rank))];

  // Résumé : les 3 plus gros écarts relatifs, stats manquantes ignorées.
  // Écart relatif = |a - b| / plus grande des deux valeurs.
  const biggestGaps = STAT_DEFS
    .map((def) => {
      const a = home.stats[def.key], b = away.stats[def.key];
      if (a === null || b === null) return null;
      const max = Math.max(a, b);
      if (max <= 0) return null;
      return { def, a, b, gap: Math.abs(a - b) / max, side: betterSide(def, a, b) };
    })
    .filter((g): g is NonNullable<typeof g> => g !== null && g.gap > 0)
    .sort((x, y) => y.gap - x.gap || x.def.rank - y.def.rank)
    .slice(0, 3);

  const gapSentence = (g: (typeof biggestGaps)[number]) => {
    const better = g.side === 0 ? home : away;
    const betterValue = g.side === 0 ? g.a : g.b;
    const otherValue = g.side === 0 ? g.b : g.a;
    const values = `${fmt(betterValue, g.def.digits, g.def.suffix)} contre ${fmt(otherValue, g.def.digits, g.def.suffix)}`;
    if (g.def.key === 'ppda') {
      return `${better.name} presse plus fort, avec un PPDA plus bas : ${values}.`;
    }
    const label = g.def.label[1] && g.def.label[1] === g.def.label[1].toUpperCase() && g.def.label[1] !== g.def.label[1].toLowerCase() ? g.def.label : g.def.label.charAt(0).toLowerCase() + g.def.label.slice(1);
    return `${better.name} a l’avantage sur ${label} : ${values}.`;
  };

  return (
    <div className="screen-in">
      <button type="button" onClick={() => go('#/')} className="tap mb-4 font-semibold" style={{ color: 'var(--accent)' }}>← Matchs</button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>{match.league} · {formatKickoff(match.kickoff)}</p>
        <DataBadge meta={meta} />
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
          {compared === 0
            ? 'Données insuffisantes : aucune stat comparable. '
            : leader
            ? `Avantage statistique pondéré : ${leader.name}, ${pts(Math.max(homeScore, awayScore))} points contre ${pts(Math.min(homeScore, awayScore))}, sur ${pts(compared)} comparables. `
            : `Égalité pondérée : ${pts(homeScore)} points chacun. `}
          Ça décrit des tendances, ça ne promet aucun vainqueur : un match se joue aussi sur le contexte ci-dessous.
        </p>
      </div>

      <section className="glass mt-3 p-4" aria-labelledby="plus-gros-ecarts">
        <h2 id="plus-gros-ecarts" className="font-bold">Les 3 plus gros écarts</h2>
        {biggestGaps.length > 0 ? (
          <ul className="mt-2 space-y-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {biggestGaps.map((g) => (
              <li key={g.def.key} className="flex gap-2">
                <span aria-hidden className="text-white">•</span>
                <span>{gapSentence(g)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Aucun écart comparable dans les données disponibles.
          </p>
        )}
        <p className="mt-3 text-xs" style={{ color: 'var(--muted)' }}>
          Écarts relatifs entre les moyennes récentes. Une tendance, jamais une promesse de vainqueur.
        </p>
      </section>

      <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>
        Moyennes sur les derniers matchs joués : {home.name} {home.sampleMatches ?? home.form.length} match{(home.sampleMatches ?? home.form.length) > 1 ? 's' : ''},
        {' '}{away.name} {away.sampleMatches ?? away.form.length} match{(away.sampleMatches ?? away.form.length) > 1 ? 's' : ''} (5 maximum).
      </p>
      <h2 className="mb-3 mt-6 text-lg font-bold">Les 10 stats, par priorité</h2>
      <div className="glass divide-y p-2" style={{ borderColor: 'var(--border)' }}>
        {groups.map((rank) => (
          <section key={rank} className="py-1" style={{ borderColor: 'var(--border)' }}>
            <p className="px-2 pt-2 text-xs font-bold" style={{ color: 'var(--muted)' }}>Priorité {rank}</p>
            {STAT_DEFS.filter((d) => d.rank === rank).map((def) => {
          const a = home.stats[def.key], b = away.stats[def.key];
          const [sa, sb] = shares(def, a, b);
          const side = betterSide(def, a, b);
          const missing = a === null || b === null;
          return (
            <div key={def.key} className="px-2 py-3">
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
          </section>
        ))}
      </div>

      <h2 className="mb-3 mt-6 text-lg font-bold">Contexte du match</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {[{ t: home, c: match.context.home }, { t: away, c: match.context.away }].map(({ t, c }) => (
          <div key={t.id} className="glass p-4">
            <p className="mb-2 flex items-center gap-2 font-bold"><TeamBadge team={t} size={28} /> {t.name}</p>
            <ul className="space-y-1.5 text-sm" style={{ color: 'var(--muted)' }}>
              <li>🏟️ {c.venue}</li>
              <li>🔋 Fatigue : {c.fatigue ?? 'Non disponible'}</li>
              <li>🩹 Blessures : {c.injuries === null ? 'Non disponible' : c.injuries.length ? c.injuries.join(', ') : 'aucune signalée'}</li>
              <li>🟥 Suspensions : {c.suspensions === null ? 'Non disponible' : c.suspensions.length ? c.suspensions.join(', ') : 'aucune'}</li>
              <li>📈 Adversaires récents : {t.form.length ? t.form.slice(0, 5).map((f) => f.opponent).join(', ') : 'Non disponible'}</li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
