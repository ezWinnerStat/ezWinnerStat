// Regroupement de l'accueil, au choix de la personne, comme des dossiers :
// par date, par championnat (niveau décroissant) ou par pertinence.
// Tri dans chaque groupe : par heure ou par écart de score.
import type { Match } from '../types';

export type GroupMode = 'date' | 'championnat' | 'pertinence';
export type SortMode = 'heure' | 'ecart';

export interface Groupable {
  match: Match;
  favorite: boolean;
  hot: boolean;
  /** Écart de score 0-100, null si non comparable. */
  gap: number | null;
}

export interface MatchGroup<T extends Groupable> {
  key: string;
  label: string;
  detail?: string;
  items: T[];
}

/**
 * Niveau du championnat, plus petit = plus haut.
 * Grands championnats européens d'abord, divisions inférieures en dernier.
 * Nom seul : les ligues ambiguës portent leur pays dans les données
 * (« Premier League (Egypt) » ne prend pas le rang anglais).
 */
export function leagueRank(league: string): number {
  const name = league.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/champions league/.test(name)) return 0;
  if (/premier league/.test(name) && !/egypt|egypte|saudi|arab|\(/.test(name)) return 1;
  if (/laliga|la liga/.test(name) && !/2|segunda/.test(name)) return 2;
  if (/serie a/.test(name) && !/\(/.test(name)) return 3;
  if (/bundesliga/.test(name) && !/2/.test(name)) return 4;
  if (/ligue 1/.test(name)) return 5;
  if (/europa league|conference league/.test(name)) return 6;
  if (/eredivisie|primeira|liga portugal|premiership/.test(name)) return 7;
  if (/league one|league two|laliga2|segunda|ligue 2|serie b|2\.? bundesliga|championship/.test(name)) return 20;
  return 10;
}

function kickoffTime(m: Match): number {
  const t = m.kickoff ? Date.parse(m.kickoff) : NaN;
  return Number.isFinite(t) ? t : Number.POSITIVE_INFINITY;
}

function sortItems<T extends Groupable>(items: T[], sort: SortMode): T[] {
  return [...items].sort((a, b) => {
    // Favoris toujours en tête de leur groupe.
    const fav = Number(b.favorite) - Number(a.favorite);
    if (fav !== 0) return fav;
    if (sort === 'ecart') {
      const gap = (b.gap ?? -1) - (a.gap ?? -1);
      if (gap !== 0) return gap;
    }
    return kickoffTime(a.match) - kickoffTime(b.match);
  });
}

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dateLabel(date: Date, now: Date): string {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const formatted = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  if (localDayKey(date) === localDayKey(now)) return `Aujourd’hui · ${capitalized}`;
  if (localDayKey(date) === localDayKey(tomorrow)) return `Demain · ${capitalized}`;
  return capitalized;
}

export function groupMatches<T extends Groupable>(
  items: T[], mode: GroupMode, sort: SortMode, now = new Date(),
): MatchGroup<T>[] {
  if (mode === 'championnat') {
    const byLeague = new Map<string, T[]>();
    for (const item of items) {
      const list = byLeague.get(item.match.league) ?? [];
      list.push(item);
      byLeague.set(item.match.league, list);
    }
    return [...byLeague.entries()]
      .sort(([a], [b]) => leagueRank(a) - leagueRank(b) || a.localeCompare(b, 'fr'))
      .map(([league, list]) => ({
        key: `ligue:${league}`,
        label: league,
        detail: leagueRank(league) <= 6 ? 'Grand championnat' : undefined,
        items: sortItems(list, sort),
      }));
  }

  if (mode === 'pertinence') {
    const feu = items.filter((i) => i.hot);
    const favoris = items.filter((i) => !i.hot && i.favorite);
    const reste = items.filter((i) => !i.hot && !i.favorite);
    const groups: MatchGroup<T>[] = [];
    if (feu.length) groups.push({ key: 'pertinence:feu', label: '🔥 Matchs en feu', detail: 'Écart marqué', items: sortItems(feu, sort) });
    if (favoris.length) groups.push({ key: 'pertinence:favoris', label: '⭐ Tes favoris', items: sortItems(favoris, sort) });
    if (reste.length) {
      groups.push({
        key: 'pertinence:reste',
        label: sort === 'ecart' ? 'Plus gros écarts ensuite' : 'Les autres matchs',
        items: sortItems(reste, sort),
      });
    }
    return groups;
  }

  // Par date, heure locale du téléphone.
  const byDay = new Map<string, { date: Date | null; items: T[] }>();
  for (const item of items) {
    const date = item.match.kickoff ? new Date(item.match.kickoff) : null;
    const valid = date && !Number.isNaN(date.getTime()) ? date : null;
    const key = valid ? localDayKey(valid) : 'sans-horaire';
    const entry = byDay.get(key) ?? { date: valid, items: [] };
    entry.items.push(item);
    byDay.set(key, entry);
  }
  return [...byDay.entries()]
    .sort(([, a], [, b]) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity))
    .map(([key, { date, items: list }]) => ({
      key: `date:${key}`,
      label: date ? dateLabel(date, now) : 'Horaire non disponible',
      items: sortItems(list, sort),
    }));
}

export const GROUP_MODES: { value: GroupMode; label: string; detail: string }[] = [
  { value: 'date', label: 'Date', detail: 'Regroupés par jour, à l’heure de ton téléphone.' },
  { value: 'championnat', label: 'Championnat', detail: 'Grands championnats d’abord, puis les autres.' },
  { value: 'pertinence', label: 'Pertinence', detail: 'Matchs en feu et favoris d’abord, puis les plus gros écarts.' },
];
