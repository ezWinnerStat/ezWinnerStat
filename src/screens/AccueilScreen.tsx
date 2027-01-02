// Accueil original ezWinnerStat : le prochain match en grand, les autres en liste.
// Adapté aux données démo existantes, recherche conservée en haut de la page.
import { useMemo, useState, type CSSProperties } from 'react';
import type { DataMeta, Match, Team } from '../types';
import { DataAlert, DataBadge, FeuBadge, formatKickoff } from '../components/ui';
import { DISCLAIMER, analyseMatch, hotMatches, riskColor } from '../lib/score';
import { groupMatches } from '../lib/grouping';
import { GroupControls, GroupHeader, useGroupPrefs } from '../components/GroupControls';
import { IconChevronDown, IconClose, IconCompare, IconSearch, IconStar } from '../components/icons';

export interface MatchResume {
  id: string;
  league: string;
  kickoff: string;
  home: string;
  away: string;
  favorite: boolean;
}

interface Props {
  meta: DataMeta;
  teams: Team[];
  matches: Match[];
  favorites: string[];
  go: (hash: string) => void;
}

const glass = 'border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]';
const cardGlass = 'border border-white/[0.09] bg-gradient-to-b from-white/[0.055] to-white/[0.025] shadow-[inset_0_1px_0_rgba(255,255,255,0.09)]';

type DayFilter = 'tous' | 'aujourdhui' | 'demain';

const ALL_LEAGUES = 'Tous les championnats';

function isSameLocalDay(date: Date, reference: Date) {
  return date.getFullYear() === reference.getFullYear()
    && date.getMonth() === reference.getMonth()
    && date.getDate() === reference.getDate();
}

export default function AccueilScreen({ meta, teams, matches, favorites, go }: Props) {
  const [query, setQuery] = useState('');
  const [dayFilter, setDayFilter] = useState<DayFilter>('tous');
  const [leagueFilter, setLeagueFilter] = useState(ALL_LEAGUES);
  const groupPrefs = useGroupPrefs();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const byId = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const leagues = useMemo(
    () => [ALL_LEAGUES, ...[...new Set(matches.map((m) => m.league))].sort((a, b) => a.localeCompare(b, 'fr'))],
    [matches],
  );
  const q = query.trim().toLowerCase();
  const hasActiveFilter = Boolean(q) || dayFilter !== 'tous' || leagueFilter !== ALL_LEAGUES;

  const resumes = matches
    .filter((m) => {
      if (leagueFilter !== ALL_LEAGUES && m.league !== leagueFilter) return false;

      if (dayFilter !== 'tous') {
        if (!m.kickoff) return false;
        const kickoff = new Date(m.kickoff);
        if (Number.isNaN(kickoff.getTime())) return false;
        const reference = new Date();
        if (dayFilter === 'demain') reference.setDate(reference.getDate() + 1);
        if (!isSameLocalDay(kickoff, reference)) return false;
      }

      if (!q) return true;
      const home = byId.get(m.homeId), away = byId.get(m.awayId);
      return [home?.name, away?.name, m.league].some((s) => s?.toLowerCase().includes(q));
    })
    .map((m) => {
      const home = byId.get(m.homeId), away = byId.get(m.awayId);
      const analysis = home && away ? analyseMatch(meta, home, away) : null;
      return {
        match: m,
        favorite: favorites.includes(m.homeId) || favorites.includes(m.awayId),
        hot: false,
        gap: analysis?.scoreGap ?? null,
        id: m.id,
        league: m.league,
        kickoff: formatKickoff(m.kickoff),
        home: home?.name ?? 'Équipe inconnue',
        away: away?.name ?? 'Équipe inconnue',
        score: analysis && analysis.homeScore !== null ? `${analysis.homeScore} – ${analysis.awayScore}` : null,
        risk: analysis?.risk ? `Risque ${analysis.risk.label} ${analysis.risk.note}/10` : 'Risque non noté',
        riskColor: riskColor(analysis?.risk ?? null),
      };
    });

  // Matchs en feu : écart de score ≥ 25 et match noté, 3 maximum.
  const hot = useMemo(() => hotMatches(meta, matches, teams), [meta, matches, teams]);
  const hotIds = useMemo(() => new Set(hot.map((h) => h.match.id)), [hot]);
  const items = resumes.map((r) => ({ ...r, hot: hotIds.has(r.id) }));
  const groups = groupMatches(items, groupPrefs.mode, groupPrefs.sort);
  const ordered = items;
  const onOpen = (id: string) => go(`#/match/${id}`);

  return (
    <div className="text-white">
      <div className="mb-3 flex items-center justify-between gap-3">
        <DataBadge meta={meta} />
        <button type="button" onClick={() => go('#/comparateur')}
          className={`${glass} presse flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold`}>
          <IconCompare size={19} /> Comparer
        </button>
      </div>

      <DataAlert meta={meta} />
      <label className={`${glass} mb-3 mt-3 flex min-h-[46px] items-center gap-2 rounded-2xl px-3.5 py-1`}>
        <IconSearch className="shrink-0 text-white/60" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une équipe ou une ligue…"
          className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/40"
          aria-label="Rechercher une équipe ou une ligue" />
        {query && (
          <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}
            className="presse flex min-h-[44px] min-w-[44px] items-center justify-center text-white/60"><IconClose size={20} /></button>
        )}
      </label>

      <div className="mb-3 space-y-2" aria-label="Filtres des matchs">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Filtrer par jour">
          {([
            ['aujourdhui', 'Aujourd’hui'],
            ['demain', 'Demain'],
            ['tous', 'Tous'],
          ] as [DayFilter, string][]).map(([value, label]) => {
            const active = dayFilter === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setDayFilter(value)}
                className={`${active ? 'border border-white bg-white text-black' : `${glass} text-white`} presse min-h-[44px] rounded-full px-3 text-sm font-semibold`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <label className={`${glass} flex min-h-[46px] items-center gap-3 rounded-2xl px-3.5 py-1`}>
          <span className="shrink-0 text-sm font-semibold text-white/70">Championnat</span>
          <select
            value={leagueFilter}
            onChange={(e) => setLeagueFilter(e.target.value)}
            aria-label="Filtrer par championnat"
            className="min-h-[44px] w-full appearance-none bg-transparent text-base font-semibold text-white outline-none [&>option]:bg-black [&>option]:text-white"
          >
            {leagues.map((league) => (
              <option key={league} value={league}>{league}</option>
            ))}
          </select>
          <IconChevronDown size={20} className="shrink-0 text-white/55" />
        </label>

        <div className="flex min-h-[44px] items-center justify-between gap-3 px-1">
          <p className="text-sm text-white/60" aria-live="polite">
            {ordered.length} match{ordered.length > 1 ? 's' : ''}{ordered.some((m) => m.favorite) ? ' · favoris en premier' : ''}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => { setQuery(''); setDayFilter('tous'); setLeagueFilter(ALL_LEAGUES); }}
              className="presse min-h-[44px] rounded-full px-3 font-semibold text-white underline decoration-white/40 underline-offset-4"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      </div>

      <GroupControls {...groupPrefs} />

      {!hasActiveFilter && groupPrefs.mode !== 'pertinence' && hot.length > 0 && (
        <section className="mb-5" aria-labelledby="matchs-en-feu">
          <h2 id="matchs-en-feu" className="mb-3 text-lg font-bold">Matchs en feu</h2>
          <div className="space-y-3">
            {hot.map(({ match: m, home, away, analysis }, i) => (
              <button key={m.id} type="button" onClick={() => onOpen(m.id)}
                aria-label={`Analyser ${home.name} contre ${away.name}, écart marqué`}
                className={`${cardGlass} feu presse carte-entree courbe w-full rounded-[20px] px-4 py-3 text-left`}
                style={{ '--entree-index': Math.min(i, 5), background: '#0b0b0d' } as CSSProperties}>
                <span className="flex items-center justify-between gap-3">
                  <FeuBadge />
                  <span className="num shrink-0 text-[13px] font-semibold text-white/70">{formatKickoff(m.kickoff)}</span>
                </span>
                <span className="mt-2 block truncate text-[16px] font-semibold leading-snug tracking-[-0.01em]">{home.name} <span className="font-normal text-white/35">–</span> {away.name}</span>
                <span className="mt-1 flex items-center justify-between gap-3 text-[13px] text-white/50">
                  <span className="truncate">{m.league}</span>
                  <span className="num shrink-0 font-bold text-white">
                    Score {analysis.homeScore} – {analysis.awayScore} · <span style={{ color: riskColor(analysis.risk) }}>Risque {analysis.risk!.label} {analysis.risk!.note}/10</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-white/55">{DISCLAIMER}</p>
        </section>
      )}

      {ordered.length === 0 && (
        <div className={`${glass} rounded-3xl p-5 text-center text-white/60`}>
          {hasActiveFilter
            ? 'Aucun match ne correspond à ces filtres. Essaie un autre jour, un autre championnat ou une autre recherche.'
            : 'Aucun match à venir dans les données actuelles.'}
        </div>
      )}

      <div className="space-y-4">
        {groups.map((group) => {
          const open = !closed.has(group.key);
          return (
            <section key={group.key} aria-label={group.label}>
              <GroupHeader label={group.label} detail={group.detail} count={group.items.length} open={open}
                onToggle={() => setClosed((prev) => {
                  const nextSet = new Set(prev);
                  if (nextSet.has(group.key)) nextSet.delete(group.key); else nextSet.add(group.key);
                  return nextSet;
                })} />
              {open && (
                <div className="mt-1 space-y-2">
                  {group.items.map((m, i) => (
                    <button key={m.id} type="button" onClick={() => onOpen(m.id)}
                      aria-label={`Analyser ${m.home} contre ${m.away}${m.hot ? ', écart marqué' : ''}`}
                      className={`${cardGlass} ${m.hot ? 'feu' : ''} presse carte-entree courbe w-full rounded-[20px] px-4 py-3 text-left`}
                      style={{ '--entree-index': Math.min(i, 5), ...(m.hot ? { background: '#0b0b0d' } : {}) } as CSSProperties}>
                      <span className="flex items-center justify-between gap-3 text-[12px] font-medium text-white/45">
                        <span className="flex min-w-0 items-center gap-1.5 truncate">
                          {m.favorite && <IconStar size={13} filled />}
                          <span className="truncate">{m.league}{m.favorite ? ' · Favori' : ''}</span>
                          {m.hot && <FeuBadge />}
                        </span>
                        <span className="num shrink-0">{m.kickoff}</span>
                      </span>
                      <span className="mt-2 flex items-end justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate text-[16px] font-semibold leading-snug tracking-[-0.01em]">{m.home}</span>
                          <span className="block truncate text-[16px] font-semibold leading-snug tracking-[-0.01em] text-white/85">{m.away}</span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1.5 pb-0.5">
                          <span className="num text-[15px] font-bold leading-none">{m.score ?? '—'}</span>
                          <span className="num whitespace-nowrap rounded-full border px-2 py-[3px] text-[11.5px] font-semibold leading-none"
                            style={{ color: m.riskColor, borderColor: `${m.riskColor}55`, background: `${m.riskColor}14` }}>{m.risk}</span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
