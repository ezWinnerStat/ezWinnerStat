// Écran Favoris : équipes suivies (persistées localement) et leurs matchs.
import type { CSSProperties } from 'react';
import type { Match, Team } from '../types';
import { FormDots, StarButton, TeamBadge, formatKickoff } from '../components/ui';
import { IconStar } from '../components/icons';

interface Props {
  teams: Team[];
  matches: Match[];
  favorites: string[];
  toggleFavorite: (id: string) => void;
  go: (hash: string) => void;
}

export default function Favorites({ teams, matches, favorites, toggleFavorite, go }: Props) {
  const favTeams = teams.filter((t) => favorites.includes(t.id));
  const byId = new Map(teams.map((t) => [t.id, t]));
  const favMatches = matches.filter((m) => favorites.includes(m.homeId) || favorites.includes(m.awayId));

  return (
    <div className="screen-in">
      <h1 className="text-3xl font-extrabold tracking-tight">Favoris</h1>
      <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Tes équipes suivies, gardées sur cet appareil.</p>

      {favTeams.length === 0 ? (
        <div className="glass mt-6 p-6 text-center">
          <p className="flex justify-center" aria-hidden><IconStar size={36} /></p>
          <p className="mt-2 font-bold">Aucun favori pour l’instant</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Touche l’étoile d’une équipe sur l’accueil pour la suivre ici.</p>
          <button type="button" onClick={() => go('#/')} className="tap mt-4 rounded-full px-5 py-2.5 font-bold" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>
            Voir les matchs
          </button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {favTeams.map((t, i) => (
              <div key={t.id} className="glass carte-entree flex items-center gap-3 p-4" style={{ '--entree-index': Math.min(i, 5) } as CSSProperties}>
                <TeamBadge team={t} />
                <button type="button" className="tap min-w-0 flex-1 text-left" onClick={() => go(`#/equipe/${t.id}`)}>
                  <span className="block truncate font-bold">{t.name}</span>
                  <span className="block text-xs" style={{ color: 'var(--muted)' }}>{t.league}</span>
                </button>
                <FormDots results={t.form.slice(0, 5).map((f) => f.result)} />
                <StarButton active onToggle={() => toggleFavorite(t.id)} label={`Retirer ${t.name} des favoris`} />
              </div>
            ))}
          </div>

          <h2 className="mb-3 mt-6 text-lg font-bold">Leurs prochains matchs</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {favMatches.map((m, i) => {
              const home = byId.get(m.homeId)!, away = byId.get(m.awayId)!;
              return (
                <button key={m.id} type="button" onClick={() => go(`#/match/${m.id}`)} className="glass tap carte-entree p-4 text-left" style={{ '--entree-index': Math.min(i, 5) } as CSSProperties}>
                  <p className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{m.league} · {formatKickoff(m.kickoff)}</p>
                  <p className="mt-1 font-bold">{home.name} <span style={{ color: 'var(--muted)' }}>vs</span> {away.name}</p>
                  <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--accent)' }}>Comparer les 10 stats →</p>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
