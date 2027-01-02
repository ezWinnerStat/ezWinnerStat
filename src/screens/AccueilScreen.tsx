// Accueil original ezWinnerStat : le prochain match en grand, les autres en liste.
// Adapté aux données démo existantes, recherche conservée en haut de la page.
import { useMemo, useState, type CSSProperties } from 'react';
import type { DataMeta, Match, Team } from '../types';
import { DataAlert, DataBadge, FeuBadge, formatKickoff } from '../components/ui';
import { DISCLAIMER, hotMatches } from '../lib/score';
import { IconArrowRight, IconChevronDown, IconClose, IconCompare, IconSearch, IconStar } from '../components/icons';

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

const glass = 'border border-white/15 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]';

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
  const byId = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const leagues = useMemo(
    () => [ALL_LEAGUES, ...[...new Set(matches.map((m) => m.league))].sort((a, b) => a.localeCompare(b, 'fr'))],
    [matches],
  );
  const q = query.trim().toLowerCase();
  const hasActiveFilter = Boolean(q) || dayFilter !== 'tous' || leagueFilter !== ALL_LEAGUES;

  const resumes: MatchResume[] = matches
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
    .map((m) => ({
      favorite: favorites.includes(m.homeId) || favorites.includes(m.awayId),
      id: m.id,
      league: m.league,
      kickoff: formatKickoff(m.kickoff),
      home: byId.get(m.homeId)?.name ?? 'Équipe inconnue',
      away: byId.get(m.awayId)?.name ?? 'Équipe inconnue',
    }));

  // Matchs en feu : écart de score ≥ 40 et match noté, 3 maximum.
  const hot = useMemo(() => hotMatches(meta, matches, teams), [meta, matches, teams]);

  // Favoris d'abord, ordre chronologique conservé dans chaque groupe.
  const ordered = [...resumes].sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const [next, ...others] = ordered;
  const onOpen = (id: string) => go(`#/match/${id}`);

  return (
    <div className="text-white">
      <div className="mb-3 flex items-center justify-between gap-3">
        <DataBadge meta={meta} />
        <button type="button" onClick={() => go('#/comparateur')}
          className={`${glass} presse flex min-h-[44px] items-center gap-2 rounded-full px-4 font-bold`}>
          <IconCompare size={19} /> Comparer
        </button>
      </div>

      <DataAlert meta={meta} />
      <label className={`${glass} mb-4 mt-4 flex min-h-[52px] items-center gap-2 rounded-2xl px-4 py-2`}>
        <IconSearch className="shrink-0 text-white/60" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une équipe ou une ligue…"
          className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/40"
          aria-label="Rechercher une équipe ou une ligue" />
        {query && (
          <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}
            className="presse flex min-h-[44px] min-w-[44px] items-center justify-center text-white/60"><IconClose size={20} /></button>
        )}
      </label>

      <div className="mb-4 space-y-2" aria-label="Filtres des matchs">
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

        <label className={`${glass} flex min-h-[52px] items-center gap-3 rounded-3xl px-4 py-2`}>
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

      {!hasActiveFilter && hot.length > 0 && (
        <section className="mb-5" aria-labelledby="matchs-en-feu">
          <h2 id="matchs-en-feu" className="mb-3 text-lg font-bold">Matchs en feu</h2>
          <div className="space-y-3">
            {hot.map(({ match: m, home, away, analysis }, i) => (
              <button key={m.id} type="button" onClick={() => onOpen(m.id)}
                aria-label={`Analyser ${home.name} contre ${away.name}, écart marqué`}
                className={`${glass} feu presse carte-entree courbe w-full rounded-3xl p-4 text-left`}
                style={{ '--entree-index': Math.min(i, 5), background: '#0b0b0d' } as CSSProperties}>
                <span className="flex items-center justify-between gap-3">
                  <FeuBadge />
                  <span className="num shrink-0 text-[13px] font-semibold text-white/70">{formatKickoff(m.kickoff)}</span>
                </span>
                <span className="mt-3 block truncate text-[19px] font-bold leading-tight">{home.name} – {away.name}</span>
                <span className="mt-1 flex items-baseline justify-between gap-3 text-sm text-white/60">
                  <span className="truncate">{m.league}</span>
                  <span className="num shrink-0 font-bold text-white">
                    Score {analysis.homeScore} – {analysis.awayScore} · Risque {analysis.risk!.label} {analysis.risk!.note}/10
                  </span>
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-white/55">{DISCLAIMER}</p>
        </section>
      )}

      {!next && (
        <div className={`${glass} rounded-3xl p-5 text-center text-white/60`}>
          {hasActiveFilter
            ? 'Aucun match ne correspond à ces filtres. Essaie un autre jour, un autre championnat ou une autre recherche.'
            : 'Aucun match à venir dans les données actuelles.'}
        </div>
      )}

      {next && (
        <button type="button" onClick={() => onOpen(next.id)}
          aria-label={`Analyser ${next.home} contre ${next.away}`}
          className={`${glass} glass-blur presse carte-entree courbe w-full rounded-3xl p-5 text-left`} style={{ '--entree-index': 0 } as CSSProperties}>
          <span className="flex items-baseline justify-between gap-3 text-[13px] font-semibold text-white/60"><span className="flex min-w-0 items-center gap-1.5 truncate">{next.favorite && <IconStar size={15} filled />}{next.league}{next.favorite ? ' · Favori' : ''}</span><span className="num shrink-0">{next.kickoff}</span></span>
          <span className="mt-5 block text-[32px] font-bold leading-[1.05] tracking-[-0.03em]">{next.home}</span>
          <span className="my-1 block text-sm font-semibold uppercase tracking-[0.18em] text-white/45">contre</span>
          <span className="block text-[32px] font-bold leading-[1.05] tracking-[-0.03em]">{next.away}</span>
          <span className="mt-5 flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-center font-bold text-black">
            Analyser le match <IconArrowRight size={20} />
          </span>
        </button>
      )}

      {others.length > 0 && (
        <ul className={`${glass} courbe mt-4 divide-y divide-white/10 rounded-3xl px-4`}>
          {others.map((m, i) => (
            <li key={m.id} className="carte-entree" style={{ '--entree-index': Math.min(i + 1, 5) } as CSSProperties}>
              <button type="button" onClick={() => onOpen(m.id)}
                aria-label={`Analyser ${m.home} contre ${m.away}`}
                className="presse flex min-h-[64px] w-full items-center justify-between gap-3 py-3 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-[17px] font-bold leading-tight">{m.home} – {m.away}</span>
                  <span className="mt-1 flex items-center gap-1.5 truncate text-[13px] text-white/55">{m.favorite && <IconStar size={14} filled />}{m.league}{m.favorite ? ' · Favori' : ''}</span>
                </span>
                <span className="num shrink-0 text-right text-[13px] font-semibold text-white/70">{m.kickoff}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
