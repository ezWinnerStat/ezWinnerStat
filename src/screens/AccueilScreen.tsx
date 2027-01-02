// Accueil original ezWinnerStat : le prochain match en grand, les autres en liste.
// Adapté aux données démo existantes, recherche conservée en haut de la page.
import { useMemo, useState } from 'react';
import type { DataMeta, Match, Team } from '../types';
import { DataBadge, formatKickoff } from '../components/ui';
import '../components/effets.css';

export interface MatchResume {
  id: string;
  league: string;
  kickoff: string;
  home: string;
  away: string;
}

interface Props {
  meta: DataMeta;
  teams: Team[];
  matches: Match[];
  go: (hash: string) => void;
}

const glass = 'border border-white/15 bg-white/[0.08] backdrop-blur-2xl';

export default function AccueilScreen({ meta, teams, matches, go }: Props) {
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const q = query.trim().toLowerCase();

  const resumes: MatchResume[] = matches
    .filter((m) => {
      if (!q) return true;
      const home = byId.get(m.homeId), away = byId.get(m.awayId);
      return [home?.name, away?.name, m.league].some((s) => s?.toLowerCase().includes(q));
    })
    .map((m) => ({
      id: m.id,
      league: m.league,
      kickoff: formatKickoff(m.kickoff),
      home: byId.get(m.homeId)?.name ?? 'Équipe inconnue',
      away: byId.get(m.awayId)?.name ?? 'Équipe inconnue',
    }));

  const [next, ...others] = resumes;
  const onOpen = (id: string) => go(`#/match/${id}`);

  return (
    <div className="text-white">
      <div className="mb-3 flex items-center justify-between gap-3">
        <DataBadge meta={meta} />
      </div>

      <label className={`${glass} mb-4 flex min-h-[52px] items-center gap-2 rounded-3xl px-4 py-3`}>
        <span aria-hidden>🔎</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une équipe ou une ligue…"
          className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/40"
          aria-label="Rechercher une équipe ou une ligue" />
        {query && (
          <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center text-lg text-white/60">✕</button>
        )}
      </label>

      {!next && (
        <div className={`${glass} rounded-3xl p-5 text-center text-white/60`}>
          {q ? `Aucun match pour « ${query} ». Essaie un autre nom d’équipe.` : 'Aucun match à venir dans les données actuelles.'}
        </div>
      )}

      {next && (
        <button type="button" onClick={() => onOpen(next.id)}
          aria-label={`Analyser ${next.home} contre ${next.away}`}
          className={`${glass} presse entree courbe w-full rounded-[28px] p-6 text-left`}>
          <span className="block text-sm text-white/60">{next.league}, {next.kickoff}</span>
          <span className="mt-4 block text-3xl font-bold leading-tight">{next.home}</span>
          <span className="block text-lg text-white/50">contre</span>
          <span className="block text-3xl font-bold leading-tight">{next.away}</span>
          <span className="mt-5 flex min-h-[48px] items-center justify-center rounded-full bg-white py-3 text-center font-semibold text-black">
            Analyser le match
          </span>
        </button>
      )}

      {others.length > 0 && (
        <ul className={`${glass} entree courbe mt-4 divide-y divide-white/10 rounded-3xl px-4`}>
          {others.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => onOpen(m.id)}
                aria-label={`Analyser ${m.home} contre ${m.away}`}
                className="presse min-h-[64px] w-full py-3 text-left">
                <span className="block font-semibold">{m.home} – {m.away}</span>
                <span className="block text-xs text-white/55">{m.league}, {m.kickoff}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
