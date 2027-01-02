// Écran Match : comparaison des 2 équipes sur les 10 stats de Dawells.
// Barres comparatives, définitions en une ligne, contexte, indication honnête.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { DataMeta, Match, Team } from '../types';
import { STAT_DEFS, type StatDef } from '../data/statDefs';
import { DataAlert, DataBadge, FormDots, StarButton, TeamBadge, fmt, formatKickoff } from '../components/ui';
import { IconArrowLeft, IconBattery, IconCard, IconChart, IconCompass, IconHealth, IconHome, IconPlane, IconShare, IconStadium } from '../components/icons';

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
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);
  // Retour : glissement vers la droite (--normal), puis navigation.
  // Animations réduites : navigation immédiate, aucun déplacement.
  const back = () => {
    if (leaving) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { go('#/'); return; }
    setLeaving(true);
    leaveTimer.current = window.setTimeout(() => go('#/'), 250);
  };
  const shareMatch = async () => {
    const url = window.location.href;
    const text = `${home.name} – ${away.name} (${match.league}, ${formatKickoff(match.kickoff)}) : analyse ezWinnerStat, tendances seulement, aucune promesse de vainqueur.`;
    try {
      if (navigator.share) { await navigator.share({ title: 'ezWinnerStat', text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShareState('copied');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      try { await navigator.clipboard.writeText(`${text} ${url}`); setShareState('copied'); }
      catch { setShareState('error'); }
    }
  };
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
    <div key={match.id} className={leaving ? 'match-sortie' : 'match-entree'}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" onClick={back} className="tap flex min-h-[44px] items-center gap-2 font-bold" style={{ color: 'var(--accent)' }}><IconArrowLeft size={20} /> Matchs</button>
        <button type="button" onClick={shareMatch} className="glass tap flex min-h-[44px] items-center gap-2 px-4 font-bold">
          <IconShare size={19} /> Partager
        </button>
      </div>
      {shareState !== 'idle' && (
        <p className="mb-3 text-sm" role="status" style={{ color: 'var(--muted)' }}>
          {shareState === 'copied' ? 'Lien du match copié.' : 'Partage impossible sur cet appareil : copie l’adresse dans le navigateur.'}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>{match.league} · {formatKickoff(match.kickoff)}</p>
        <DataBadge meta={meta} />
      </div>

      <DataAlert meta={meta} teams={[home, away]} />
      <div className="glass glass-blur carte-entree mt-3 grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-4" style={{ '--entree-index': 0 } as CSSProperties}>
        {[home, away].map((t, i) => (
          <div key={t.id} className={`flex flex-col items-center gap-2 text-center ${i === 1 ? 'order-3' : ''}`}>
            <TeamBadge team={t} size={52} />
            <button type="button" className="tap flex min-h-[44px] items-center text-[19px] font-bold leading-[1.08] tracking-[-0.02em]" onClick={() => go(`#/equipe/${t.id}`)}>{t.name}</button>
            <FormDots results={t.form.slice(0, 5).map((f) => f.result)} />
            <StarButton active={favorites.includes(t.id)} onToggle={() => toggleFavorite(t.id)}
              label={favorites.includes(t.id) ? `Retirer ${t.name} des favoris` : `Ajouter ${t.name} aux favoris`} />
          </div>
        ))}
        <span className="order-2 pt-4 text-sm font-extrabold tracking-[0.16em]" style={{ color: 'var(--faint)' }}>VS</span>
      </div>

      <div className="glass carte-entree mt-3 p-4" role="note" style={{ '--entree-index': 1 } as CSSProperties}>
        <p className="flex items-center gap-2 font-bold"><IconCompass size={20} /> Indication, pas une promesse</p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          {compared === 0
            ? 'Données insuffisantes : aucune stat comparable. '
            : leader
            ? `Avantage statistique pondéré : ${leader.name}, ${pts(Math.max(homeScore, awayScore))} points contre ${pts(Math.min(homeScore, awayScore))}, sur ${pts(compared)} comparables. `
            : `Égalité pondérée : ${pts(homeScore)} points chacun. `}
          Ça décrit des tendances, ça ne promet aucun vainqueur : un match se joue aussi sur le contexte ci-dessous.
        </p>
      </div>

      <section className="glass carte-entree mt-3 p-4" aria-labelledby="plus-gros-ecarts" style={{ '--entree-index': 2 } as CSSProperties}>
        <h2 id="plus-gros-ecarts" className="font-bold">Les 3 plus gros écarts</h2>
        {biggestGaps.length > 0 ? (
          <ul className="mt-2 space-y-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {biggestGaps.map((g, i) => (
              <li key={g.def.key} className="flex gap-3">
                <span aria-hidden className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-black">{i + 1}</span>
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
      <div className="glass carte-entree divide-y p-2" style={{ borderColor: 'var(--border)', '--entree-index': 3 } as CSSProperties}>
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
                <span className={`num w-[76px] shrink-0 text-[17px] font-extrabold ${a === null ? 'text-sm' : ''}`} style={{ color: side === 0 ? 'var(--accent)' : undefined }}>
                  {fmt(a, def.digits, def.suffix)}
                </span>
                <span className="min-w-0 flex-1 text-center">
                  <span className="block font-semibold leading-tight">{def.label}</span>
                  <span className="block text-xs leading-snug" style={{ color: 'var(--muted)' }}>{def.hint}</span>
                </span>
                <span className={`num w-[76px] shrink-0 text-right text-[17px] font-extrabold ${b === null ? 'text-sm' : ''}`} style={{ color: side === 1 ? 'var(--accent)' : undefined }}>
                  {fmt(b, def.digits, def.suffix)}
                </span>
              </div>
              {missing ? (
                <p className="mt-1 text-center text-xs" style={{ color: 'var(--muted)' }}>Stat incomplète : pas de comparaison inventée.</p>
              ) : (
                <div className="mt-2 flex gap-1" aria-hidden>
                  <div className="flex h-2 flex-1 justify-end overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
                    <div className="bar-fill bar-fill--gauche h-full rounded-full" style={{ width: `${sa}%`, marginLeft: 'auto', background: side === 0 ? 'var(--accent)' : 'var(--draw)' }} />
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


      <h2 className="mb-3 mt-6 text-lg font-bold">Derniers résultats</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {[home, away].map((t) => {
          const homeForm = t.form.filter((f) => f.home);
          const awayForm = t.form.filter((f) => !f.home);
          const record = (list: typeof t.form) => list.length
            ? `${list.filter((f) => f.result === 'V').length} V · ${list.filter((f) => f.result === 'N').length} N · ${list.filter((f) => f.result === 'D').length} D`
            : 'Non disponible';
          return (
            <section key={t.id} className="glass p-4" aria-label={`Derniers résultats de ${t.name}`}>
              <p className="flex items-center gap-2 font-bold"><TeamBadge team={t} size={28} /> {t.name}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <p className="flex items-center justify-center gap-1.5 text-xs font-bold" style={{ color: 'var(--muted)' }}><IconHome size={16} /> Domicile</p>
                  <p className="num mt-1 font-extrabold">{record(homeForm)}</p>
                </div>
                <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <p className="flex items-center justify-center gap-1.5 text-xs font-bold" style={{ color: 'var(--muted)' }}><IconPlane size={16} /> Extérieur</p>
                  <p className="num mt-1 font-extrabold">{record(awayForm)}</p>
                </div>
              </div>
              {t.form.length ? (
                <ul className="mt-3 divide-y" style={{ borderColor: 'var(--border)' }}>
                  {t.form.slice(0, 5).map((f, i) => (
                    <li key={`${f.opponent}-${i}`} className="flex min-h-[44px] items-center gap-2 py-2 text-sm">
                      <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white"
                        style={{ background: f.result === 'V' ? 'var(--good)' : f.result === 'D' ? 'var(--bad)' : 'var(--draw)' }}>{f.result}</span>
                      <span className="min-w-0 flex-1 truncate">{f.home ? 'Dom.' : 'Ext.'} · {f.opponent}</span>
                      <span className="num shrink-0 font-extrabold">{f.scoreFor} – {f.scoreAgainst}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>Derniers résultats : Non disponible.</p>
              )}
            </section>
          );
        })}
      </div>

      <h2 className="mb-3 mt-6 text-lg font-bold">Contexte du match</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {[{ t: home, c: match.context.home }, { t: away, c: match.context.away }].map(({ t, c }) => (
          <div key={t.id} className="glass p-4">
            <p className="mb-2 flex items-center gap-2 font-bold"><TeamBadge team={t} size={28} /> {t.name}</p>
            <ul className="space-y-1.5 text-sm" style={{ color: 'var(--muted)' }}>
              <li className="flex gap-2"><IconStadium size={19} className="shrink-0" /><span>{c.venue}</span></li>
              <li className="flex gap-2"><IconBattery size={19} className="shrink-0" /><span>Fatigue : {c.fatigue ?? 'Non disponible'}</span></li>
              <li className="flex gap-2"><IconHealth size={19} className="shrink-0" /><span>Blessures : {c.injuries === null ? 'Non disponible' : c.injuries.length ? c.injuries.join(', ') : 'aucune signalée'}</span></li>
              <li className="flex gap-2"><IconCard size={19} className="shrink-0" /><span>Suspensions : {c.suspensions === null ? 'Non disponible' : c.suspensions.length ? c.suspensions.join(', ') : 'aucune'}</span></li>
              <li className="flex gap-2"><IconChart size={19} className="shrink-0" /><span>Adversaires récents : {t.form.length ? t.form.slice(0, 5).map((f) => f.opponent).join(', ') : 'Non disponible'}</span></li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
