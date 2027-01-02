// Score pondéré, résumé informatif, note de risque et matchs en feu.
// Score proportionnel : chaque stat partage ses points selon l'écart réel
// entre les deux valeurs (part = valeur / somme des deux, inversée si plus
// bas = meilleur), pondéré par priorité (rang 1 = 10 points, rang 10 = 1,
// lignes « pour / contre » d'un même rang partagées). Un petit écart donne
// donc un score proche de 50-50, jamais un 100-0 trompeur. Borne dure :
// le score reste entre 20 et 80, même si une équipe domine tout.
// Résumé informatif seulement : aucune cote, aucune mise, aucun lien de paris.
import type { DataMeta, Match, Team } from '../types';
import { STAT_DEFS, type StatDef } from '../data/statDefs';

export const DISCLAIMER = 'Indication statistique, pas une prédiction. Parier comporte un risque de perte.';

export interface Gap {
  def: StatDef;
  a: number;
  b: number;
  /** Écart relatif |a - b| / plus grande des deux valeurs, 0 à 1. */
  gap: number;
  /** 0 = domicile meilleur, 1 = extérieur meilleur, -1 = égalité. */
  side: 0 | 1 | -1;
}

/** Couleur de la note de risque : jamais « sûr », le vert reste un risque modéré. */
export function riskColor(risk: RiskNote | null): string {
  if (!risk) return 'var(--muted)';
  return risk.label === 'Modéré' ? '#34d399' : risk.label === 'Élevé' ? '#facc15' : '#f87171';
}

export interface RiskNote {
  label: 'Modéré' | 'Élevé' | 'Très élevé';
  /** Sur 10, 10 = le plus risqué. Jamais « faible » ni « sûr ». */
  note: 6 | 8 | 9;
}

export interface MatchAnalysis {
  /** Points pondérés bruts et total comparable. */
  homePoints: number;
  awayPoints: number;
  compared: number;
  /** Score sur 100 par équipe, total = 100. null si rien de comparable. */
  homeScore: number | null;
  awayScore: number | null;
  /** Écart entre les deux scores, en points sur 100. */
  scoreGap: number | null;
  /** Tous les écarts relatifs comparables, du plus gros au plus petit. */
  gaps: Gap[];
  /** Nombre de stats (rangs 1 à 10) incomplètes pour ce match. */
  missingStats: number;
  /** null = Non noté, raisons dans unratedReasons. */
  risk: RiskNote | null;
  unratedReasons: string[];
}

function betterSide(def: StatDef, a: number, b: number): 0 | 1 | -1 {
  if (a === b) return -1;
  const homeBetter = def.lowerBetter ? a < b : a > b;
  return homeBetter ? 0 : 1;
}

export function sampleOf(team: Team): number {
  return team.sampleMatches ?? team.form.length;
}

export function analyseMatch(meta: DataMeta, home: Team, away: Team, now = Date.now()): MatchAnalysis {
  let homePoints = 0, awayPoints = 0, compared = 0;
  const gaps: Gap[] = [];
  const incompleteRanks = new Set<number>();

  for (const def of STAT_DEFS) {
    const a = home.stats[def.key], b = away.stats[def.key];
    if (a === null || b === null) { incompleteRanks.add(def.rank); continue; }
    const weight = (11 - def.rank) / STAT_DEFS.filter((d) => d.rank === def.rank).length;
    compared += weight;
    const side = betterSide(def, a, b);
    // Part proportionnelle de l'équipe à domicile sur cette stat.
    const total = a + b;
    const homeShare = total > 0 ? (def.lowerBetter ? b / total : a / total) : 0.5;
    homePoints += weight * homeShare;
    awayPoints += weight * (1 - homeShare);
    const max = Math.max(a, b);
    if (max > 0 && a !== b) gaps.push({ def, a, b, gap: Math.abs(a - b) / max, side });
  }
  gaps.sort((x, y) => y.gap - x.gap || x.def.rank - y.def.rank);

  const rawScore = compared > 0 ? (homePoints / compared) * 100 : null;
  // Borne 20-80 : aucun score extrême, même domination totale.
  const homeScore = rawScore === null ? null : Math.round(Math.min(80, Math.max(20, rawScore)));
  const awayScore = homeScore === null ? null : 100 - homeScore;
  const scoreGap = homeScore === null || awayScore === null ? null : Math.abs(homeScore - awayScore);
  const missingStats = incompleteRanks.size;

  const unratedReasons: string[] = [];
  for (const t of [home, away]) {
    const n = sampleOf(t);
    if (n < 5) unratedReasons.push(`${t.name} : moyennes sur ${n} match${n > 1 ? 's' : ''} seulement, moins de 5`);
  }
  if (missingStats > 3) unratedReasons.push(`${missingStats} stats sur 10 manquantes, plus de 3`);
  const ageMs = now - Date.parse(meta.updatedAt);
  if (!Number.isFinite(ageMs) || ageMs > 24 * 60 * 60 * 1000) {
    unratedReasons.push('données de plus de 24 h');
  }
  if (scoreGap === null) unratedReasons.push('aucune stat comparable');

  let risk: RiskNote | null = null;
  if (unratedReasons.length === 0 && scoreGap !== null) {
    // Seuils recalibrés sur le score proportionnel (distribution réelle :
    // écart médian ~10, max ~32) : 60-40 ou plus = Modéré, 55-45 = Élevé.
    if (scoreGap >= 20) risk = { label: 'Modéré', note: 6 };
    else if (scoreGap >= 10) risk = { label: 'Élevé', note: 8 };
    else risk = { label: 'Très élevé', note: 9 };
  }

  return { homePoints, awayPoints, compared, homeScore, awayScore, scoreGap, gaps, missingStats, risk, unratedReasons };
}

/** Phrase d'écart simple, valeurs des deux côtés. fmt injecté pour éviter un cycle d'import. */
export function gapSentence(
  g: Gap, home: Team, away: Team,
  fmt: (value: number | null, digits?: number, suffix?: string) => string,
): string {
  const better = g.side === 0 ? home : away;
  const betterValue = g.side === 0 ? g.a : g.b;
  const otherValue = g.side === 0 ? g.b : g.a;
  const values = `${fmt(betterValue, g.def.digits, g.def.suffix)} contre ${fmt(otherValue, g.def.digits, g.def.suffix)}`;
  if (g.def.key === 'ppda') return `${better.name} presse plus fort, avec un PPDA plus bas : ${values}.`;
  const label = g.def.label[1] && g.def.label[1] === g.def.label[1].toUpperCase() && g.def.label[1] !== g.def.label[1].toLowerCase()
    ? g.def.label
    : g.def.label.charAt(0).toLowerCase() + g.def.label.slice(1);
  return `${better.name} a l’avantage sur ${label} : ${values}.`;
}

/**
 * Résumé pour le parieur, 3 phrases maximum : avantage statistique,
 * ses 2 plus gros points forts, le point fort de l'adversaire.
 * Informatif seulement, aucune promesse.
 */
export function bettorSummary(
  analysis: MatchAnalysis, home: Team, away: Team,
  fmt: (value: number | null, digits?: number, suffix?: string) => string,
): string[] {
  const { homeScore, awayScore, gaps } = analysis;
  if (homeScore === null || awayScore === null) {
    return ['Données insuffisantes pour dégager un avantage statistique sur ce match.'];
  }
  if (homeScore === awayScore) {
    const sentences = [`Aucune équipe n’a l’avantage statistique : score de ${homeScore} partout sur 100.`];
    const homeBest = gaps.find((g) => g.side === 0);
    const awayBest = gaps.find((g) => g.side === 1);
    if (homeBest) sentences.push(`Point fort de ${home.name} : ${lowerFirst(stripTeam(gapSentence(homeBest, home, away, fmt), home.name))}`);
    if (awayBest) sentences.push(`Point fort de ${away.name} : ${lowerFirst(stripTeam(gapSentence(awayBest, home, away, fmt), away.name))}`);
    return sentences.slice(0, 3);
  }
  const leaderSide = homeScore > awayScore ? 0 : 1;
  const leader = leaderSide === 0 ? home : away;
  const other = leaderSide === 0 ? away : home;
  const sentences = [
    `${leader.name} a l’avantage statistique, score ${Math.max(homeScore, awayScore)} contre ${Math.min(homeScore, awayScore)} sur 100.`,
  ];
  const strengths = gaps.filter((g) => g.side === leaderSide).slice(0, 2);
  if (strengths.length) {
    sentences.push(`Ses plus gros points forts : ${strengths.map((g) => lowerFirst(stripPeriod(stripTeam(gapSentence(g, home, away, fmt), leader.name)))).join(' ; ')}.`);
  }
  const otherBest = gaps.find((g) => g.side !== leaderSide && g.side !== -1);
  if (otherBest) {
    sentences.push(`Le point fort de ${other.name} : ${lowerFirst(stripTeam(gapSentence(otherBest, home, away, fmt), other.name))}`);
  }
  return sentences.slice(0, 3);
}

function stripTeam(s: string, name: string): string {
  return s.startsWith(`${name} `) ? s.slice(name.length + 1) : s;
}
function stripPeriod(s: string): string {
  return s.endsWith('.') ? s.slice(0, -1) : s;
}
function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export interface HotMatch {
  match: Match;
  home: Team;
  away: Team;
  analysis: MatchAnalysis;
}

/**
 * Matchs en feu : écart de score de 25 ou plus (environ 62-38, rare sur
 * le score proportionnel) et match noté,
 * 3 maximum, les plus gros écarts, matchs à venir seulement.
 */
export function hotMatches(meta: DataMeta, matches: Match[], teams: Team[], now = Date.now()): HotMatch[] {
  const byId = new Map(teams.map((t) => [t.id, t]));
  return matches
    .filter((m) => m.kickoff !== null && Date.parse(m.kickoff) > now)
    .flatMap((match) => {
      const home = byId.get(match.homeId), away = byId.get(match.awayId);
      if (!home || !away) return [];
      const analysis = analyseMatch(meta, home, away, now);
      if (analysis.risk === null || analysis.scoreGap === null || analysis.scoreGap < 25) return [];
      return [{ match, home, away, analysis }];
    })
    .sort((x, y) => (y.analysis.scoreGap! - x.analysis.scoreGap!)
      || Date.parse(x.match.kickoff!) - Date.parse(y.match.kickoff!))
    .slice(0, 3);
}
