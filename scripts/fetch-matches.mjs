// Récupère les matchs à venir et les moyennes des 5 derniers matchs joués
// de chaque équipe via PitchAPI, puis écrit public/data/matches.json.
//
// La clé est lue UNIQUEMENT depuis la variable d'environnement PITCH_KEY
// (Secret GitHub en automatisation, jamais dans le code, les journaux ou le site).
//
// Usage :
//   PITCH_KEY=… node scripts/fetch-matches.mjs [--date AAAA-MM-JJ] [--days 7]
//     [--max-matches 40] [--history-days 120] [--out public/data/matches.json]
//
// En cas d'erreur ou de limite, le script s'arrête SANS écraser un
// matches.json valide existant (écriture atomique par fichier temporaire).
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const API_BASE = 'https://api.pitchapi.dev/v1';
export const SET_PIECE_SITUATIONS = new Set(['FromCorner', 'SetPiece', 'FreeKick', 'ThrowInSetPiece']);

const STAT_KEYS = [
  'xgFor', 'xgAgainst', 'bigChancesFor', 'bigChancesAgainst',
  'shotsOnTargetFor', 'shotsOnTargetAgainst', 'shotsInBox', 'touchesInBox',
  'ppda', 'fieldTilt', 'highRecoveries', 'setPieceXgFor', 'setPieceXgAgainst',
  'possession',
];

export class PitchApiError extends Error {
  constructor(message, { status = null, code = null, retryAfter = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round = (n, digits = 3) => (n === null ? null : Math.round(n * 10 ** digits) / 10 ** digits);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Client PitchAPI minimal : en-tête X-API-KEY, enveloppe { data }, retries bornés sur 429/5xx. */
export function createPitchClient({ apiKey, fetchFn = fetch, baseUrl = API_BASE, maxRetries = 3, sleepFn = sleep } = {}) {
  if (!apiKey) throw new PitchApiError('Variable PITCH_KEY absente : impossible d’appeler PitchAPI.');
  return async function fetchJson(path) {
    let lastError = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      let res;
      try {
        res = await fetchFn(`${baseUrl}${path}`, {
          headers: { 'X-API-KEY': apiKey, Accept: 'application/json' },
        });
      } catch (e) {
        lastError = new PitchApiError(`Réseau injoignable pour ${path} : ${e.message}`);
        if (attempt < maxRetries) { await sleepFn(1000 * 2 ** attempt); continue; }
        throw lastError;
      }
      const body = await res.json().catch(() => null);
      if (res.ok && body && 'data' in body) return body.data;
      const code = body?.error?.code ?? null;
      const message = body?.error?.message ?? `HTTP ${res.status}`;
      const retryAfter = Number(res.headers?.get?.('retry-after')) || null;
      lastError = new PitchApiError(`PitchAPI ${path} : ${message}`, { status: res.status, code, retryAfter });
      const retryable = res.status === 429 || res.status >= 500;
      // Quota journalier épuisé : réessayer ne sert à rien avant minuit UTC.
      if (!retryable || code === 'DAILY_QUOTA_EXCEEDED' || attempt === maxRetries) throw lastError;
      const wait = Math.min(retryAfter ? retryAfter * 1000 : 1000 * 2 ** attempt, 60_000);
      await sleepFn(wait);
    }
    throw lastError;
  };
}

/** Valeur d'item /stats : chaîne + format_type. « 12 (54%) » → 12. Absent/illisible → null. */
export function parseStatValue(raw) {
  if (isNum(raw)) return raw;
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^-?\d+(?:[.,]\d+)?/);
  if (!m) return null;
  const n = Number(m[0].replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/**
 * Items /stats du match entier : période « All/Full/Total » si présente,
 * sinon somme des périodes (mi-temps) pour les clés demandées.
 * Retourne Map clé → { home, away } (nombres ou null).
 */
export function extractStatItems(statsData) {
  const periods = Array.isArray(statsData?.periods) ? statsData.periods : [];
  const full = periods.find((p) => /^(all|full|total|match)$/i.test(String(p.period ?? '').trim()));
  const chosen = full ? [full] : periods;
  const out = new Map();
  for (const period of chosen) {
    for (const group of period.groups ?? []) {
      for (const item of group.items ?? []) {
        if (!item?.key) continue;
        const home = parseStatValue(item.home);
        const away = parseStatValue(item.away);
        const prev = out.get(item.key);
        if (!prev) out.set(item.key, { home, away });
        else {
          out.set(item.key, {
            home: prev.home === null || home === null ? null : prev.home + home,
            away: prev.away === null || away === null ? null : prev.away + away,
          });
        }
      }
    }
  }
  return out;
}

const pct = (v) => (isNum(v) ? (v <= 1 ? v * 100 : v) : null);

/**
 * Stats des deux équipes pour UN match joué, depuis /stats + /shots + /advanced.
 * « Concédé » = valeur de l'adversaire dans le même match.
 * advancedData peut être null (ANALYTICS_UNAVAILABLE) → stats avancées null.
 * shotsData sans tirs → stats tirs null (jamais un faux zéro).
 */
export function extractMatchTeamStats(match, { statsData = null, shotsData = null, advancedData = null } = {}) {
  const items = extractStatItems(statsData);
  const periods = Array.isArray(shotsData?.periods) ? shotsData.periods : [];
  const shots = periods.flatMap((p) => (Array.isArray(p.shots) ? p.shots : []));
  const hasShots = shots.length > 0;
  const shotsOf = (teamId) => shots.filter((s) => s.team_id === teamId);
  const sumXg = (list) => round(list.reduce((sum, s) => sum + (isNum(s.expected_goals) ? s.expected_goals : 0), 0));

  const advancedOf = (teamId) => {
    const teams = Array.isArray(advancedData?.teams) ? advancedData.teams : [];
    return teams.find((t) => t.team?.id === teamId) ?? null;
  };

  const side = (teamId, opponentId, isHome) => {
    const pick = (key) => {
      const item = items.get(key);
      if (!item) return null;
      return isHome ? item.home : item.away;
    };
    const pickOpp = (key) => {
      const item = items.get(key);
      if (!item) return null;
      return isHome ? item.away : item.home;
    };
    const own = shotsOf(teamId);
    const opp = shotsOf(opponentId);
    const adv = advancedOf(teamId);
    return {
      // 1. xG hors penalties : champ npxg, sinon somme des tirs hors Penalty.
      xgFor: pick('npxg') ?? (hasShots ? sumXg(own.filter((s) => s.situation !== 'Penalty')) : null),
      xgAgainst: pickOpp('npxg') ?? (hasShots ? sumXg(opp.filter((s) => s.situation !== 'Penalty')) : null),
      // 2. Grosses occasions (penalties toujours comptés par la source).
      bigChancesFor: pick('big_chances'),
      bigChancesAgainst: pickOpp('big_chances'),
      // 3. Tirs cadrés, recoupables par is_on_target.
      shotsOnTargetFor: pick('shots_on_target') ?? (hasShots ? own.filter((s) => s.is_on_target).length : null),
      shotsOnTargetAgainst: pickOpp('shots_on_target') ?? (hasShots ? opp.filter((s) => s.is_on_target).length : null),
      // 4. Tirs dans la surface, comptés tir par tir.
      shotsInBox: hasShots ? own.filter((s) => s.is_inside_box).length : null,
      // 5. Touches surface absentes de la source : entrées dans la surface,
      //    approchées et dites comme telles dans l'app.
      touchesInBox: isNum(adv?.territory?.box_entries) ? adv.territory.box_entries : null,
      // 6. PPDA (plus bas = pressing plus fort).
      ppda: isNum(adv?.defending?.ppda) ? adv.defending.ppda : null,
      // 7. Field tilt, part d'activité dans le dernier tiers.
      fieldTilt: pct(adv?.territory?.field_tilt),
      // 8. Possessions gagnées à 40 m ou moins du but adverse.
      highRecoveries: isNum(adv?.defending?.high_turnovers) ? adv.defending.high_turnovers : null,
      // 9. xG coups de pied arrêtés, calculé par filtre de situation.
      setPieceXgFor: hasShots ? sumXg(own.filter((s) => SET_PIECE_SITUATIONS.has(s.situation))) : null,
      setPieceXgAgainst: hasShots ? sumXg(opp.filter((s) => SET_PIECE_SITUATIONS.has(s.situation))) : null,
      // 10. Possession pass_share : part des livraisons tentées, dite à l'écran.
      possession: pct(adv?.territory?.possession_pct),
    };
  };

  return {
    [match.home_team.id]: side(match.home_team.id, match.away_team.id, true),
    [match.away_team.id]: side(match.away_team.id, match.home_team.id, false),
  };
}

/** Moyennes en ignorant les null ; aucun échantillon → null. Échantillons par stat. */
export function averageStats(perMatchStats) {
  const stats = {};
  const samples = {};
  for (const key of STAT_KEYS) {
    const values = perMatchStats.map((s) => s?.[key]).filter(isNum);
    samples[key] = values.length;
    stats[key] = values.length ? round(values.reduce((a, b) => a + b, 0) / values.length) : null;
  }
  return { stats, samples };
}

const leagueName = (league) => (typeof league === 'string' ? league : league?.name ?? 'Ligue non disponible');
const shortName = (name) => name.split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || '?';
const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }));
  return out;
}

/**
 * Construit le jeu de données complet. fetchJson est injectable pour les tests
 * simulés. Toute erreur sur les matchs à venir ou l'historique fait échouer
 * l'ensemble : l'appelant n'écrit rien, l'ancien fichier reste valide.
 */
export async function buildDataset({
  fetchJson,
  startDate,
  days = 7,
  maxMatches = 40,
  historyDays = 120,
  now = new Date(),
  log = () => {},
}) {
  // 1. Matchs à venir sur la fenêtre demandée.
  const upcoming = [];
  for (let d = 0; d < days; d++) {
    const date = addDays(startDate, d);
    const data = await fetchJson(`/date/${date}?status=upcoming`);
    for (const m of data?.matches ?? []) upcoming.push(m);
  }
  upcoming.sort((a, b) => String(a.time_utc ?? '').localeCompare(String(b.time_utc ?? '')));
  const selected = upcoming.slice(0, maxMatches);
  if (!selected.length) throw new PitchApiError(`Aucun match à venir entre le ${startDate} et ${days} jour(s) : fichier existant conservé.`);

  const teamsById = new Map();
  for (const m of selected) {
    for (const side of [m.home_team, m.away_team]) {
      if (!teamsById.has(side.id)) {
        teamsById.set(side.id, { id: side.id, name: side.name, league: leagueName(m.league), history: [] });
      }
    }
  }
  log(`${selected.length} match(s) à venir, ${teamsById.size} équipe(s).`);

  // 2. Historique : remonter jour par jour jusqu'à 5 matchs joués par équipe.
  const needed = () => [...teamsById.values()].some((t) => t.history.length < 5);
  for (let back = 1; back <= historyDays && needed(); back++) {
    const date = addDays(startDate, -back);
    const data = await fetchJson(`/date/${date}`);
    for (const m of data?.matches ?? []) {
      if (m.score_home === null || m.score_home === undefined || m.score_away === null || m.score_away === undefined) continue;
      for (const side of [m.home_team, m.away_team]) {
        const team = teamsById.get(side.id);
        if (team && team.history.length < 5 && !team.history.some((h) => h.id === m.id)) team.history.push(m);
      }
    }
  }

  // 3. Détails des matchs d'historique uniques : /stats + /shots + /advanced.
  const historyMatches = new Map();
  for (const team of teamsById.values()) for (const m of team.history) historyMatches.set(m.id, m);
  log(`${historyMatches.size} match(s) d'historique à détailler.`);
  const details = new Map();
  await mapLimit([...historyMatches.values()], 4, async (m) => {
    const [statsData, shotsData, advancedData] = await Promise.all([
      fetchJson(`/matches/${m.id}/stats`),
      fetchJson(`/matches/${m.id}/shots`),
      fetchJson(`/matches/${m.id}/advanced`).catch((e) => {
        // Match jamais noté : stats avancées absentes, pas une erreur fatale.
        if (e.code === 'ANALYTICS_UNAVAILABLE' || e.status === 404) return null;
        throw e;
      }),
    ]);
    details.set(m.id, extractMatchTeamStats(m, { statsData, shotsData, advancedData }));
  });

  // 4. Équipes : moyennes, forme, nombre réel de matchs.
  const teams = [...teamsById.values()].map((team) => {
    const perMatch = team.history.map((m) => details.get(m.id)?.[team.id]).filter(Boolean);
    const { stats, samples } = averageStats(perMatch);
    const form = team.history.map((m) => {
      const home = m.home_team.id === team.id;
      const scoreFor = home ? m.score_home : m.score_away;
      const scoreAgainst = home ? m.score_away : m.score_home;
      return {
        opponent: home ? m.away_team.name : m.home_team.name,
        opponentLevel: null, // la source ne le fournit pas : jamais inventé
        home,
        scoreFor,
        scoreAgainst,
        result: scoreFor > scoreAgainst ? 'V' : scoreFor < scoreAgainst ? 'D' : 'N',
      };
    });
    return {
      id: team.id,
      name: team.name,
      short: shortName(team.name),
      league: team.league,
      color: '#3a3a3c',
      stats,
      statSamples: samples,
      sampleMatches: team.history.length,
      form,
    };
  });

  // 5. Matchs à venir : contexte honnête, la source ne fournit ni blessures,
  //    ni suspensions, ni fatigue → null, affiché « Non disponible ».
  const matches = selected.map((m) => ({
    id: m.id,
    league: leagueName(m.league),
    kickoff: m.time_utc ?? null,
    homeId: m.home_team.id,
    awayId: m.away_team.id,
    context: {
      home: { injuries: null, suspensions: null, fatigue: null, venue: 'Domicile' },
      away: { injuries: null, suspensions: null, fatigue: null, venue: 'Extérieur' },
    },
  }));

  return {
    schemaVersion: 1,
    source: 'PitchAPI',
    updatedAt: now.toISOString(),
    teams,
    matches,
  };
}

/** Écriture atomique : temporaire puis renommage, jamais de fichier tronqué. */
export async function writeDatasetAtomic(outPath, dataset) {
  const abs = resolve(outPath);
  await mkdir(dirname(abs), { recursive: true });
  const tmp = `${abs}.tmp-${process.pid}`;
  await writeFile(tmp, `${JSON.stringify(dataset, null, 2)}\n`, 'utf8');
  await rename(tmp, abs);
  return abs;
}

function parseArgs(argv) {
  const args = { days: 7, maxMatches: 40, historyDays: 120, out: 'public/data/matches.json', date: new Date().toISOString().slice(0, 10) };
  for (let i = 0; i < argv.length; i++) {
    const [flag, inline] = argv[i].split('=');
    const value = inline ?? argv[++i];
    if (flag === '--date') args.date = value;
    else if (flag === '--days') args.days = Number(value);
    else if (flag === '--max-matches') args.maxMatches = Number(value);
    else if (flag === '--history-days') args.historyDays = Number(value);
    else if (flag === '--out') args.out = value;
    else throw new PitchApiError(`Option inconnue : ${flag}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(args.date)) throw new PitchApiError(`Date invalide : ${args.date} (AAAA-MM-JJ attendu).`);
  for (const [name, v] of [['--days', args.days], ['--max-matches', args.maxMatches], ['--history-days', args.historyDays]]) {
    if (!Number.isInteger(v) || v < 1) throw new PitchApiError(`${name} doit être un entier ≥ 1.`);
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const fetchJson = createPitchClient({ apiKey: process.env.PITCH_KEY });
  const dataset = await buildDataset({
    fetchJson,
    startDate: args.date,
    days: args.days,
    maxMatches: args.maxMatches,
    historyDays: args.historyDays,
    log: (msg) => console.log(msg),
  });
  const out = await writeDatasetAtomic(args.out, dataset);
  console.log(`Écrit : ${out} (${dataset.matches.length} matchs, ${dataset.teams.length} équipes, source ${dataset.source}, ${dataset.updatedAt}).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`Échec, fichier existant conservé : ${e.message}`);
    process.exitCode = 1;
  });
}
