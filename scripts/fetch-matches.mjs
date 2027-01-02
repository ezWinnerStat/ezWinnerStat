// Récupère les matchs à venir et les moyennes des 5 derniers matchs joués
// de chaque équipe via PitchAPI, puis écrit public/data/matches.json.
//
// La clé est lue UNIQUEMENT depuis la variable d'environnement PITCH_KEY
// (Secret GitHub en automatisation, jamais dans le code, les journaux ou le site).
//
// Usage :
//   PITCH_KEY=… node scripts/fetch-matches.mjs [--date AAAA-MM-JJ] [--days 10]
//     [--max-matches 60] [--history-days 120] [--out public/data/matches.json]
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

// Alias défensifs : la doc PitchAPI nomme big_chances et shots_on_target,
// mais le libellé réel des items peut varier selon la ligue/le fournisseur.
const STAT_KEY_ALIASES = {
  big_chance: 'big_chances',
  big_chances_created: 'big_chances',
  bigchancecreated: 'big_chances',
  clear_cut_chances: 'big_chances',
  shots_on_goal: 'shots_on_target',
  on_target_scoring_att: 'shots_on_target',
};
const canonicalStatKey = (key) => {
  const k = String(key).trim().toLowerCase().replace(/[\s-]+/g, '_');
  return STAT_KEY_ALIASES[k] ?? k;
};

// Étiquette de période normalisée : « FullTime », « full_time », « ALL »,
// « 1ST », « FirstHalf »… La doc ne publie pas l'énumération exacte, donc
// reconnaissance large. Audit réel 2027-01-01 : avec l'ancien test strict
// ^(all|full|total|match)$, la période totale n'était pas reconnue et
// sommée AVEC les mi-temps → tirs cadrés doublés (médiane 7,8) et
// grosses occasions null (valeur vide en mi-temps + valeur totale = null).
const periodLabel = (p) => String(p?.period ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const isFullPeriod = (p) => /^(all|full|fulltime|total|match|overall|ft|0)$/.test(periodLabel(p));
const isHalfPeriod = (p) => /^(1st|2nd|firsthalf|secondhalf|1|2|half1|half2)$/.test(periodLabel(p));

/**
 * Items /stats du match entier : période totale si présente (elle seule,
 * jamais sommée aux mi-temps), sinon somme des deux mi-temps uniquement.
 * Une valeur vide dans une période ne doit pas empoisonner une valeur
 * lisible d'une autre période du même niveau.
 * Retourne Map clé → { home, away } (nombres ou null).
 */
export function extractStatItems(statsData) {
  const periods = Array.isArray(statsData?.periods) ? statsData.periods : [];
  const full = periods.find(isFullPeriod);
  const halves = periods.filter(isHalfPeriod);
  const chosen = full ? [full] : halves.length ? halves : periods;
  const out = new Map();
  for (const period of chosen) {
    for (const group of period.groups ?? []) {
      for (const item of group.items ?? []) {
        if (!item?.key && !item?.title) continue;
        // Clé d'abord, titre en secours (« Big chances », « Shots on target »).
        let key = canonicalStatKey(item.key ?? '');
        if (!['npxg', 'big_chances', 'shots_on_target'].includes(key) && item.title) {
          const byTitle = canonicalStatKey(item.title);
          if (['big_chances', 'shots_on_target'].includes(byTitle)) key = byTitle;
        }
        const home = parseStatValue(item.home);
        const away = parseStatValue(item.away);
        const prev = out.get(key);
        if (!prev) out.set(key, { home, away });
        else {
          // Somme des mi-temps : null seulement si les deux sont illisibles ;
          // une mi-temps vide ne détruit pas l'autre valeur.
          out.set(key, {
            home: prev.home === null ? home : home === null ? prev.home : prev.home + home,
            away: prev.away === null ? away : away === null ? prev.away : prev.away + away,
          });
        }
      }
    }
  }
  return out;
}


/**
 * Clé composite d'un tir : équipe + minute + coordonnées + xG.
 * Diagnostic run 7 : les étiquettes de période réelles de /shots sont
 * inconnues (le dédoublonnage par période du run 5 n'a rien changé aux
 * tirs cadrés, médiane toujours ~8), donc on dédoublonne le tir lui-même,
 * quelle que soit la période qui le répète (total, mi-temps, autre).
 * Composantes absentes → repli sur l'id, sinon tir gardé tel quel :
 * jamais d'effondrement de tirs distincts sur une clé incomplète.
 */
const shotCompositeKey = (shot) => {
  const minute = shot?.minute ?? shot?.time ?? shot?.minute_second ?? null;
  const x = shot?.x ?? shot?.shot_x ?? shot?.location?.x ?? null;
  const y = shot?.y ?? shot?.shot_y ?? shot?.location?.y ?? null;
  const xg = shot?.expected_goals ?? shot?.xg ?? null;
  if (!shot?.team_id || !isNum(minute) || !isNum(x) || !isNum(y) || !isNum(xg)) return null;
  const n = (v) => Math.round(v * 10000) / 10000;
  return `${shot.team_id}|${n(minute)}|${n(x)}|${n(y)}|${n(xg)}`;
};

/**
 * Tirs /shots du match entier, dédoublonnés par clé composite
 * (équipe+minute+coordonnées+xG) et par id, toutes périodes confondues.
 * Appliqué avant tirs cadrés, tirs surface et xG CPA.
 */
export function extractShots(shotsData) {
  const periods = Array.isArray(shotsData?.periods) ? shotsData.periods : [];
  const seen = new Set();
  const shots = [];
  for (const period of periods) {
    for (const shot of Array.isArray(period.shots) ? period.shots : []) {
      const keys = [shotCompositeKey(shot), shot?.id ? `id:${shot.id}` : null].filter(Boolean);
      if (keys.some((k) => seen.has(k))) continue;
      for (const k of keys) seen.add(k);
      shots.push(shot);
    }
  }
  return shots;
}

const diagLabel = (v) => {
  const s = String(v ?? '').trim().slice(0, 40).replace(/[^\p{L}\p{N} _\-/.()+]/gu, '?');
  return s || '(absent)';
};

/**
 * Diagnostic /shots, comptages seulement (aucun id, aucun nom) :
 * étiquettes de période brutes et distribution event_type avant/après
 * dédoublonnage composite. Journalisé dans le workflow pour le run 7.
 */
export function shotsDiagnostics(shotsData) {
  const periods = Array.isArray(shotsData?.periods) ? shotsData.periods : [];
  const periodCounts = {};
  const eventTypesRaw = {};
  let rawShots = 0;
  for (const period of periods) {
    const label = diagLabel(period?.period);
    const list = Array.isArray(period.shots) ? period.shots : [];
    periodCounts[label] ??= { periods: 0, shots: 0 };
    periodCounts[label].periods += 1;
    periodCounts[label].shots += list.length;
    rawShots += list.length;
    for (const shot of list) {
      const type = diagLabel(shot?.event_type);
      eventTypesRaw[type] = (eventTypesRaw[type] ?? 0) + 1;
    }
  }
  const deduped = extractShots(shotsData);
  const eventTypesDeduped = {};
  // Combinaisons event_type x champs booléens documentés, comptages
  // seulement : prouve au run 8 quelle part d'AttemptSaved est bloquée
  // et si is_on_target suit la même définition élargie.
  const combos = {};
  const boolLabel = (v) => (v === true ? 'oui' : v === false ? 'non' : 'absent');
  for (const shot of deduped) {
    const type = diagLabel(shot?.event_type);
    eventTypesDeduped[type] = (eventTypesDeduped[type] ?? 0) + 1;
    const key = `${type} | bloqué=${boolLabel(shot?.is_blocked)} | is_on_target=${boolLabel(shot?.is_on_target)} | sauvé_ligne=${boolLabel(shot?.is_saved_off_line)}`;
    combos[key] = (combos[key] ?? 0) + 1;
  }
  return { periodCounts, eventTypesRaw, eventTypesDeduped, combos, rawShots, dedupedShots: deduped.length };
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
  const shots = extractShots(shotsData);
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
    // Tirs cadrés : comptés systématiquement depuis /shots quand les
    // tirs sont présents, par event_type Goal / AttemptSaved ou sauvetage
    // sur la ligne (is_saved_off_line). Le champ is_on_target est ignoré :
    // audit réel, il marquait des tirs non cadrés et gonflait la stat.
    // La valeur /stats est aussi ignorée pour cette stat. Sans tirs :
    // null, jamais la valeur /stats ni un faux zéro.
    // Diagnostic run 7 prouvé : AttemptSaved = 6188/12463 tirs (~50 %),
    // il inclut les tirs bloqués par un défenseur. La doc PitchAPI
    // (docs/shots) documente is_blocked : « Whether a defender blocked
    // the shot before it reached the goal ». Cadré = Goal, ou
    // AttemptSaved non bloqué, ou sauvé sur la ligne (dernier défenseur
    // = cadré au sens usuel). Un Goal bloqué n'existe pas ; par sécurité
    // is_blocked exclut tout sauf le sauvetage sur la ligne.
    const isOnTarget = (s) => {
      if (s.is_saved_off_line === true) return true;
      if (s.is_blocked === true) return false;
      const eventType = String(s.event_type ?? '').toLowerCase().replace(/[^a-z]/g, '');
      return eventType === 'goal' || eventType === 'attemptsaved';
    };
    const countedSot = (shotList) => (hasShots ? shotList.filter(isOnTarget).length : null);
    return {
      // 1. xG hors penalties : champ npxg, sinon somme des tirs hors Penalty.
      xgFor: pick('npxg') ?? (hasShots ? sumXg(own.filter((s) => s.situation !== 'Penalty')) : null),
      xgAgainst: pickOpp('npxg') ?? (hasShots ? sumXg(opp.filter((s) => s.situation !== 'Penalty')) : null),
      // 2. Grosses occasions (penalties toujours comptés par la source).
      bigChancesFor: pick('big_chances'),
      bigChancesAgainst: pickOpp('big_chances'),
      // 3. Tirs cadrés : Goal / AttemptSaved / sauvé sur la ligne, /shots uniquement.
      shotsOnTargetFor: countedSot(own),
      shotsOnTargetAgainst: countedSot(opp),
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
  days = 10,
  maxMatches = 60,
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
  // Filtre coups d'envoi passés au moment de la génération : status=upcoming
  // renvoie aussi des matchs du jour déjà commencés (audit : 3 passés
  // affichés « à venir »). Dédoublonnage par id au passage.
  const seen = new Set();
  const future = upcoming.filter((m) => {
    if (!m?.id || seen.has(m.id)) return false;
    seen.add(m.id);
    const kickoff = Date.parse(m.time_utc ?? '');
    return Number.isFinite(kickoff) && kickoff > now.getTime();
  });
  // Tous les championnats acceptés (décision Dawells 2027-01-01), fenêtre
  // 10 jours, plafond 60 (quota API : ~10 appels fenêtre + ≤120 appels
  // historique + ~3 appels par match d'historique unique, très loin des
  // 15 000 req/jour annoncés). Quotas par ligue majeure européenne
  // identifiée par nom ET pays, pour 60 matchs : Premier League
  // (Angleterre) 10, LaLiga 10, Serie A (Italie) 9, Bundesliga 8,
  // Ligue 1 8, coupes d'Europe 7. Aucun monopole Espagne/France ni
  // d'une autre ligue : tour de rôle entre majeures dans leur quota,
  // puis autres championnats chronologiquement, puis seulement le
  // surplus des majeures en tour de rôle équilibré si la place reste.
  const norm = (v) => String(v ?? '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const COUNTRY_ALIASES = {
    england: ['england', 'angleterre', 'eng', 'gb eng', 'united kingdom', 'great britain'],
    spain: ['spain', 'espagne', 'espana', 'es', 'esp'],
    italy: ['italy', 'italie', 'italia', 'it', 'ita'],
    germany: ['germany', 'allemagne', 'deutschland', 'de', 'deu', 'ger'],
    france: ['france', 'fr', 'fra'],
    netherlands: ['netherlands', 'pays bas', 'holland', 'nl', 'nld', 'ned'],
    portugal: ['portugal', 'pt', 'prt', 'por'],
    europe: ['europe', 'uefa', 'eu'],
  };
  // Catégories majeures européennes et quota pour un plafond de 60.
  const MAJOR_CATEGORIES = [
    { names: ['premier league'], country: 'england', quota60: 10 },
    { names: ['la liga', 'laliga'], country: 'spain', quota60: 10 },
    { names: ['serie a'], country: 'italy', quota60: 9 },
    { names: ['bundesliga'], country: 'germany', quota60: 8 },
    { names: ['ligue 1'], country: 'france', quota60: 8 },
    { names: ['champions league', 'europa league', 'conference league'], country: 'europe', quota60: 7 },
  ];
  const leagueCountry = (m) => {
    const league = m.league && typeof m.league === 'object' ? m.league : {};
    const raw = league.country ?? league.country_name ?? league.country_code
      ?? league.nation ?? league.region ?? m.country ?? m.country_name ?? null;
    if (raw && typeof raw === 'object') return norm(raw.name ?? raw.code ?? raw.alpha2 ?? '');
    return norm(raw);
  };
  // Noms de ligues sans ambiguïté européenne si le pays est absent.
  // « Premier League » / « Serie A » seuls sont ambigus (Égypte, Brésil…)
  // → pays européen exigé pour eux.
  const EUROPEAN_NAME_ONLY = [
    'la liga','laliga','bundesliga','ligue 1',
    'champions league','europa league','conference league',
  ];
  const majorIndex = (m) => {
    const name = norm(leagueName(m.league));
    const country = leagueCountry(m);
    // Pays explicite dans le nom (« Egyptian Premier League ») : jamais
    // la priorité d'un autre pays, même sans champ pays.
    if (/\b(egypt|egyptian|egypte)\b/.test(name)) return -1;
    // Divisions inférieures jamais confondues avec la première division.
    if (name.includes('2 bundesliga') || name.includes('ligue 2')
      || name.includes('serie b') || name.includes('laliga2')
      || name.includes('la liga 2') || name.includes('segunda')) return -1;
    return MAJOR_CATEGORIES.findIndex((cat) => {
      const matched = cat.names.find((n) => name === n || name.includes(n));
      if (!matched) return false;
      // Coupes UEFA : nom sans ambiguïté, pays Europe/absent/autre accepté.
      if (cat.country === 'europe') return true;
      if (!country) return EUROPEAN_NAME_ONLY.includes(matched); // nom ambigu sans pays : pas de priorité
      return COUNTRY_ALIASES[cat.country].includes(country);
    });
  };
  const rawLeagueCountry = (m) => {
    const league = m.league && typeof m.league === 'object' ? m.league : {};
    const raw = league.country ?? league.country_name ?? league.country_code
      ?? league.nation ?? league.region ?? m.country ?? m.country_name ?? null;
    if (raw && typeof raw === 'object') return String(raw.name ?? raw.code ?? raw.alpha2 ?? '').trim();
    return String(raw ?? '').trim();
  };
  const AMBIGUOUS_LEAGUES = new Set(['premier league','serie a','super league','pro league','first division','championship','league one','league two','primera division','liga 1']);
  const displayLeague = (m) => {
    const name = leagueName(m.league);
    const country = rawLeagueCountry(m);
    if (!country || !AMBIGUOUS_LEAGUES.has(norm(name))) return name;
    if (norm(name).includes(norm(country))) return name;
    return `${name} (${country})`;
  };
  const byKickoff = (a, b) => String(a.time_utc).localeCompare(String(b.time_utc));
  const majorGroups = new Map();
  const others = [];
  for (const m of [...future].sort(byKickoff)) {
    const i = majorIndex(m);
    if (i === -1) others.push(m);
    else {
      if (!majorGroups.has(i)) majorGroups.set(i, []);
      majorGroups.get(i).push(m);
    }
  }
  const selected = [];
  const groupOrder = [...majorGroups.keys()].sort((a, b) => a - b);
  const quotaOf = (i) => Math.max(1, Math.round(maxMatches * MAJOR_CATEGORIES[i].quota60 / 60));
  const taken = new Map(groupOrder.map((i) => [i, 0]));
  // Phase 1 : tour de rôle entre ligues majeures, dans leur quota.
  for (let round = 0; selected.length < maxMatches; round++) {
    let took = false;
    for (const i of groupOrder) {
      const match = majorGroups.get(i)[round];
      if (match && taken.get(i) < quotaOf(i) && selected.length < maxMatches) {
        selected.push(match); taken.set(i, taken.get(i) + 1); took = true;
      }
    }
    if (!took) break;
  }
  // Phase 2 : autres championnats, chronologiquement.
  for (const m of others) {
    if (selected.length >= maxMatches) break;
    selected.push(m);
  }
  // Phase 3 : surplus des majeures au-delà du quota, tour de rôle
  // équilibré seulement s'il reste de la place (aucun monopole).
  for (let round = 0; selected.length < maxMatches; round++) {
    let took = false;
    for (const i of groupOrder) {
      const match = majorGroups.get(i)[quotaOf(i) + round];
      if (match && selected.length < maxMatches) { selected.push(match); took = true; }
    }
    if (!took) break;
  }
  selected.sort(byKickoff);
  if (!selected.length) throw new PitchApiError(`Aucun match à venir entre le ${startDate} et ${days} jour(s) : fichier existant conservé.`);

  const teamsById = new Map();
  for (const m of selected) {
    for (const side of [m.home_team, m.away_team]) {
      if (!teamsById.has(side.id)) {
        teamsById.set(side.id, { id: side.id, name: side.name, league: displayLeague(m), history: [] });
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
  // Diagnostic tirs (run 7) : comptages seulement, journalisés dans le
  // workflow — étiquettes de période /shots et distribution event_type.
  const diag = { periodCounts: {}, eventTypesRaw: {}, eventTypesDeduped: {}, combos: {}, rawShots: 0, dedupedShots: 0 };
  const mergeCounts = (target, source) => {
    for (const [k, v] of Object.entries(source)) target[k] = (target[k] ?? 0) + v;
  };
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
    const d = shotsDiagnostics(shotsData);
    for (const [label, c] of Object.entries(d.periodCounts)) {
      diag.periodCounts[label] ??= { periods: 0, shots: 0 };
      diag.periodCounts[label].periods += c.periods;
      diag.periodCounts[label].shots += c.shots;
    }
    mergeCounts(diag.eventTypesRaw, d.eventTypesRaw);
    mergeCounts(diag.eventTypesDeduped, d.eventTypesDeduped);
    mergeCounts(diag.combos, d.combos);
    diag.rawShots += d.rawShots;
    diag.dedupedShots += d.dedupedShots;
    details.set(m.id, extractMatchTeamStats(m, { statsData, shotsData, advancedData }));
  });
  const fmtCounts = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${v}`).join(', ') || '(aucun)';
  log(`[diagnostic tirs] périodes /shots : ${Object.entries(diag.periodCounts)
    .sort((a, b) => b[1].shots - a[1].shots)
    .map(([label, c]) => `${label} (${c.periods} période(s), ${c.shots} tirs)`).join(', ') || '(aucune)'}`);
  log(`[diagnostic tirs] tirs bruts=${diag.rawShots}, après dédoublonnage composite=${diag.dedupedShots}`);
  log(`[diagnostic tirs] event_type brut : ${fmtCounts(diag.eventTypesRaw)}`);
  log(`[diagnostic tirs] event_type dédoublonné : ${fmtCounts(diag.eventTypesDeduped)}`);
  for (const [k, v] of Object.entries(diag.combos).sort((a, b) => b[1] - a[1])) {
    log(`[diagnostic tirs] combo ${k} : ${v}`);
  }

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
    league: displayLeague(m),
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
  const args = { days: 10, maxMatches: 60, historyDays: 120, out: 'public/data/matches.json', date: new Date().toISOString().slice(0, 10) };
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
