// Écran Match : comparaison des 2 équipes sur les 10 stats de Dawells.
// Barres comparatives, définitions en une ligne, contexte, indication honnête.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { DataMeta, Match, Team } from '../types';
import { STAT_DEFS, type StatDef } from '../data/statDefs';
import { DataAlert, DataBadge, FormDots, StarButton, TeamBadge, fmt, formatKickoff } from '../components/ui';
import { IconArrowLeft, IconBattery, IconCard, IconChart, IconCompass, IconHealth, IconHome, IconPlane, IconShare, IconStadium } from '../components/icons';
import { DISCLAIMER, analyseMatch, bettorSummary, gapSentence, riskColor } from '../lib/score';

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
  // Score pondéré sur 100, résumé informatif et note de risque (src/lib/score.ts).
  const analysis = analyseMatch(meta, home, away);
  const { homeScore, awayScore, scoreGap, risk, unratedReasons } = analysis;
  const summary = bettorSummary(analysis, home, away, fmt);
  const groups = [...new Set(STAT_DEFS.map((d) => d.rank))];
  // Les 3 plus gros écarts relatifs, stats manquantes ignorées.
  const biggestGaps = analysis.gaps.slice(0, 3);

  return (
    <div key={match.id} className={leaving ? 'match-sortie' : 'match-entree'}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" onClick={back} className="liquid-control tap flex min-h-[46px] items-center gap-1.5 rounded-full px-4 font-bold"><IconArrowLeft size={20} /> Matchs</button>
        <button type="button" onClick={shareMatch} className="liquid-control tap flex min-h-[46px] items-center gap-2 rounded-full px-4 font-bold">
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
      <div className="glass glass-blur carte-entree mt-3 grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-5" style={{ '--entree-index': 0 } as CSSProperties}>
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

      <section className="glass carte-entree mt-3 p-5" aria-labelledby="score-match" style={{ '--entree-index': 1 } as CSSProperties}>
        <h2 id="score-match" className="flex items-center gap-2 font-bold"><IconCompass size={20} /> Score statistique</h2>
        {homeScore === null || awayScore === null ? (
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Score : Non disponible, aucune stat comparable.</p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-end gap-2 text-center">
              <div className="min-w-0">
                <p className="num text-[40px] font-extrabold leading-none">{homeScore}</p>
                <p className="mt-1 truncate text-sm font-semibold" style={{ color: 'var(--muted)' }}>{home.name}</p>
              </div>
              <p className="pb-1 text-sm font-bold" style={{ color: 'var(--muted)' }}>sur 100</p>
              <div className="min-w-0">
                <p className="num text-[40px] font-extrabold leading-none">{awayScore}</p>
                <p className="mt-1 truncate text-sm font-semibold" style={{ color: 'var(--muted)' }}>{away.name}</p>
              </div>
            </div>
            <div className="mt-3 flex gap-1" aria-hidden>
              <div className="flex h-2.5 flex-1 justify-end overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
                <div className="bar-fill bar-fill--gauche h-full rounded-full" style={{ width: `${homeScore}%`, marginLeft: 'auto', background: 'var(--accent)' }} />
              </div>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
                <div className="bar-fill h-full rounded-full" style={{ width: `${awayScore}%`, background: 'var(--draw)' }} />
              </div>
            </div>
            <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
              Chaque stat partage ses points selon l’écart réel, pondéré par priorité. Petit écart, score proche de 50-50 ; jamais d’extrême. Total = 100, écart : {scoreGap} points.
            </p>
          </>
        )}

        <h3 className="mt-4 font-bold">Résumé pour le parieur</h3>
        <div className="mt-1 space-y-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          {summary.map((s, i) => <p key={i}>{s}</p>)}
        </div>

        <div className="mt-5 rounded-[20px] border p-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]" style={{ borderColor: riskColor(risk), background: `color-mix(in srgb, ${riskColor(risk)} 11%, rgba(0,0,0,.55))` }} role="note">
          {risk ? (
            <>
              <p className="text-[13px] font-extrabold uppercase tracking-[0.22em]" style={{ color: 'var(--muted)' }}>Risque</p>
              <p className="num mt-1 text-[34px] font-extrabold leading-none" style={{ color: riskColor(risk) }}>{risk.label} · {risk.note}/10</p>
              <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>10 = le plus risqué, écart de score de {scoreGap} points.</p>
            </>
          ) : (
            <>
              <p className="text-[13px] font-extrabold uppercase tracking-[0.22em]" style={{ color: 'var(--muted)' }}>Risque</p>
              <p className="mt-1 text-[28px] font-extrabold leading-none" style={{ color: riskColor(null) }}>Non noté</p>
              <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{unratedReasons.join(' ; ')}.</p>
            </>
          )}
        </div>
        <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--muted)' }}>{DISCLAIMER}</p>
      </section>

      <section className="glass carte-entree mt-3 p-5" aria-labelledby="plus-gros-ecarts" style={{ '--entree-index': 2 } as CSSProperties}>
        <h2 id="plus-gros-ecarts" className="font-bold">Les 3 plus gros écarts</h2>
        {biggestGaps.length > 0 ? (
          <ul className="mt-2 space-y-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {biggestGaps.map((g, i) => (
              <li key={g.def.key} className="flex gap-3">
                <span aria-hidden className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-black">{i + 1}</span>
                <span>{gapSentence(g, home, away, fmt)}</span>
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
