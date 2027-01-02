// Service de données : lit public/data/matches.json, produit par
// scripts/fetch-matches.mjs depuis PitchAPI (clé côté script uniquement,
// jamais dans le navigateur). Aucun repli sur des données fictives :
// fichier absent ou invalide = erreur affichée, jamais un mélange réel/fictif.
import type { DataMeta, Match, Team } from '../types';

export interface Dataset {
  meta: DataMeta;
  teams: Team[];
  matches: Match[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/** Validation minimale du contrat matches.json avant tout affichage. */
export function parseDataset(raw: unknown): Dataset {
  if (!isRecord(raw)) throw new Error('matches.json illisible.');
  const { source, updatedAt, teams, matches } = raw;
  if (typeof source !== 'string' || !source) throw new Error('matches.json sans source.');
  if (typeof updatedAt !== 'string' || Number.isNaN(Date.parse(updatedAt))) {
    throw new Error('matches.json sans date de mise à jour valide.');
  }
  if (!Array.isArray(teams) || !Array.isArray(matches)) {
    throw new Error('matches.json incomplet : équipes ou matchs absents.');
  }
  for (const t of teams) {
    if (!isRecord(t) || typeof t.id !== 'string' || typeof t.name !== 'string' || !isRecord(t.stats) || !Array.isArray(t.form)) {
      throw new Error('matches.json : une équipe est mal formée.');
    }
  }
  const teamIds = new Set((teams as Team[]).map((t) => t.id));
  for (const m of matches) {
    if (!isRecord(m) || typeof m.id !== 'string' || !teamIds.has(m.homeId as string) || !teamIds.has(m.awayId as string)) {
      throw new Error('matches.json : un match référence une équipe inconnue.');
    }
  }
  return { meta: { source, updatedAt }, teams: teams as Team[], matches: matches as Match[] };
}

export async function loadDataset(fetchFn: typeof fetch = fetch): Promise<Dataset> {
  const url = `${import.meta.env.BASE_URL}data/matches.json`;
  let res: Response;
  try {
    res = await fetchFn(url, { cache: 'no-cache' });
  } catch {
    throw new Error('Impossible de charger les données : vérifie ta connexion, puis réessaie.');
  }
  if (!res.ok) {
    throw new Error(res.status === 404
      ? 'Données pas encore générées : lance le script de récupération (voir README).'
      : `Chargement des données refusé (HTTP ${res.status}).`);
  }
  const raw = await res.json().catch(() => null);
  return parseDataset(raw);
}
