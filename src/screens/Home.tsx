// Écran Accueil : recherche + matchs à venir.
import { useMemo, useState, type CSSProperties } from 'react';
import type { DataMeta, Match, Team } from '../types';
import { DataBadge, FeuBadge, FormDots, StarButton, TeamBadge, formatKickoff } from '../components/ui';
import { hotMatches } from '../lib/score';
import { IconSearch } from '../components/icons';

interface Props {
  meta: DataMeta;
  teams: Team[];
  matches: Match[];
  favorites: string[];
  toggleFavorite: (id: string) => void;
  go: (hash: string) => void;
}

export default function Home({ meta, teams, matches, favorites, toggleFavorite, go }: Props) {
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const hotIds = useMemo(() => new Set(hotMatches(meta, matches, teams).map((h) => h.match.id)), [meta, matches, teams]);
  const q = query.trim().toLowerCase();
  const visible = [...matches].sort((a, b) => Number(favorites.includes(b.homeId) || favorites.includes(b.awayId)) - Number(favorites.includes(a.homeId) || favorites.includes(a.awayId))).filter((m) => {
    if (!q) return true;
    const home = byId.get(m.homeId), away = byId.get(m.awayId);
    return [home?.name, away?.name, m.league].some((s) => s?.toLowerCase().includes(q));
  });

  return (
    <div className="screen-in">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">ezWinner<span style={{ color: 'var(--accent)' }}>Stat</span></h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Analyse de matchs, chiffres d’abord.</p>
        </div>
        <DataBadge meta={meta} />
      </header>

      <label className="glass mt-5 flex items-center gap-2 px-4 py-3">
        <IconSearch className="shrink-0" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une équipe ou une ligue…"
          className="w-full bg-transparent text-base outline-none" aria-label="Rechercher une équipe ou une ligue" />
        {query && <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')} className="tap text-lg" style={{ color: 'var(--muted)' }}>✕</button>}
      </label>

      <h2 className="mb-3 mt-6 text-lg font-bold">Matchs à venir</h2>
      {visible.length === 0 && (
        <div className="glass p-5 text-center" style={{ color: 'var(--muted)' }}>
          Aucun match pour « {query} ». Essaie un autre nom d’équipe.
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {visible.map((m, i) => {
          const home = byId.get(m.homeId)!, away = byId.get(m.awayId)!;
          return (
            <article key={m.id} className={`glass tap carte-entree min-w-0 cursor-pointer p-4 ${hotIds.has(m.id) ? 'feu' : 'overflow-hidden'}`} style={{ '--entree-index': Math.min(i, 5), ...(hotIds.has(m.id) ? { background: 'var(--bg)' } : {}) } as CSSProperties} onClick={() => go(`#/match/${m.id}`)}
              role="button" tabIndex={0} aria-label={`Analyser ${home.name} contre ${away.name}${hotIds.has(m.id) ? ', écart marqué' : ''}`}
              onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) go(`#/match/${m.id}`); }}>
              <div className="mb-3 flex items-center justify-between gap-2 text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                <span className="flex items-center gap-2">{m.league}{hotIds.has(m.id) && <FeuBadge />}</span><span>{formatKickoff(m.kickoff)}</span>
              </div>
              {[home, away].map((t) => (
                <div key={t.id} className="flex items-center gap-3 py-1.5">
                  <TeamBadge team={t} />
                  <button type="button" className="tap min-w-0 flex-1 truncate text-left font-semibold"
                    onClick={(e) => { e.stopPropagation(); go(`#/equipe/${t.id}`); }} onKeyDown={(e) => e.stopPropagation()}>{t.name}</button>
                  <FormDots results={t.form.slice(0, 5).map((f) => f.result)} />
                  <StarButton active={favorites.includes(t.id)} onToggle={() => toggleFavorite(t.id)}
                    label={favorites.includes(t.id) ? `Retirer ${t.name} des favoris` : `Ajouter ${t.name} aux favoris`} />
                </div>
              ))}
              <p className="mt-2 text-sm font-semibold" style={{ color: 'var(--accent)' }}>Comparer les 10 stats →</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
