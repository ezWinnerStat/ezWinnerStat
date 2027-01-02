// Tests du script de données avec réponses PitchAPI simulées, fidèles aux
// formes documentées (enveloppe data, items /stats en chaînes, tirs groupés
// par période, advanced typé). Aucun appel réel, aucune clé.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  averageStats, buildDataset, extractMatchTeamStats, extractShots, extractStatItems, parseStatValue, shotsDiagnostics, writeDatasetAtomic,
} from './fetch-matches.mjs';

const A = { id: 't_A', name: 'Alpha FC' };
const B = { id: 't_B', name: 'Beta United' };
const C = { id: 't_C', name: 'Gamma City' };
const league = { id: 'l_1', name: 'Ligue Test', country: 'France' };

const upcoming = {
  id: 'm_next', league, home_team: A, away_team: B,
  score_home: null, score_away: null, status: 'not_started', time_utc: '2027-01-03T20:00:00Z',
};
const played1 = {
  id: 'm_p1', league, home_team: A, away_team: C,
  score_home: 2, score_away: 1, status: 'finished', time_utc: '2026-12-30T20:00:00Z',
};
const played2 = {
  id: 'm_p2', league, home_team: B, away_team: A,
  score_home: 0, score_away: 0, status: 'finished', time_utc: '2026-12-28T20:00:00Z',
};

const statsFor = (npxg, big, sot) => ({
  match_id: 'x', home_team: A, away_team: C,
  periods: [{
    period: 'All',
    groups: [
      { group_name: 'Expected goals', items: [{ key: 'npxg', title: 'NPxG', home: String(npxg[0]), away: String(npxg[1]), format_type: 'double' }] },
      { group_name: 'Big chances', items: [{ key: 'big_chances', title: 'Big chances', home: String(big[0]), away: String(big[1]), format_type: 'integer' }] },
      { group_name: 'Shots', items: [{ key: 'shots_on_target', title: 'Shots on target', home: String(sot[0]), away: String(sot[1]), format_type: 'integer' }] },
    ],
  }],
});

const shot = (team_id, situation, expected_goals, is_inside_box, is_on_target, event_type, is_saved_off_line = false) => ({
  id: `s_${team_id}_${situation}_${expected_goals}_${event_type ?? ''}_${is_saved_off_line}`, team_id, situation, expected_goals,
  is_inside_box, is_on_target, x: 95, y: 34, shot_type: 'RightFoot', minute: 10,
  event_type: event_type ?? (is_on_target ? 'AttemptSaved' : 'Miss'),
  player: { id: 'p_1', name: 'Joueur Test' }, is_blocked: false, is_own_goal: false, is_saved_off_line,
});

const shots1 = {
  match_id: 'm_p1',
  periods: [{
    period: 'FirstHalf',
    shots: [
      shot('t_A', 'RegularPlay', 0.4, true, true),
      shot('t_A', 'FromCorner', 0.2, true, false),
      shot('t_A', 'Penalty', 0.76, true, true),
      shot('t_C', 'FreeKick', 0.1, false, true),
    ],
  }],
};
const shots2 = {
  match_id: 'm_p2',
  periods: [{ period: 'FirstHalf', shots: [shot('t_B', 'SetPiece', 0.3, true, true), shot('t_A', 'RegularPlay', 0.5, false, false)] }],
};

const advancedFor = ([home, away]) => ({
  match_id: 'x',
  teams: [home, away].map(([team, ppda, tilt, poss, box, high]) => ({
    team: { id: team.id, name: team.name }, actions: 800,
    defending: { ppda, high_turnovers: high },
    territory: { field_tilt: tilt, possession_pct: poss, box_entries: box },
  })),
});

function mockFetchJson(path) {
  const routes = {
    '/date/2027-01-02?status=upcoming': { date: '2027-01-02', matches: [upcoming] },
    '/date/2027-01-01': { date: '2027-01-01', matches: [] },
    '/date/2026-12-31': { date: '2026-12-31', matches: [] },
    '/date/2026-12-30': { date: '2026-12-30', matches: [played1] },
    '/date/2026-12-29': { date: '2026-12-29', matches: [] },
    '/date/2026-12-28': { date: '2026-12-28', matches: [played2] },
    '/matches/m_p1/stats': statsFor([1.6, 0.7], [3, 1], [5, 2]),
    '/matches/m_p1/shots': shots1,
    '/matches/m_p1/advanced': advancedFor([[A, 9.5, 0.62, 58, 24, 7], [C, 12.1, 0.38, 42, 11, 3]]),
    '/matches/m_p2/stats': statsFor([0.8, 1.1], [1, 2], [2, 4]),
    '/matches/m_p2/shots': shots2,
    // m_p2 jamais noté : advanced absent, stats avancées null, pas d'échec.
  };
  if (path === '/matches/m_p2/advanced') {
    const e = new Error('analytics unavailable'); e.status = 404; e.code = 'ANALYTICS_UNAVAILABLE';
    return Promise.reject(e);
  }
  if (path in routes) return Promise.resolve(routes[path]);
  if (path.startsWith('/date/')) return Promise.resolve({ date: path.slice(6, 16), matches: [] });
  return Promise.reject(new Error(`Route simulée inconnue : ${path}`));
}

test('parseStatValue lit les chaînes /stats et refuse le vide', () => {
  assert.equal(parseStatValue('12 (54%)'), 12);
  assert.equal(parseStatValue('1.85'), 1.85);
  assert.equal(parseStatValue(''), null);
  assert.equal(parseStatValue(null), null);
});

test('extractMatchTeamStats : concédé = adversaire, CPA calculé, entrées surface approchées', () => {
  const out = extractMatchTeamStats(played1, {
    statsData: statsFor([1.6, 0.7], [3, 1], [5, 2]),
    shotsData: shots1,
    advancedData: advancedFor([[A, 9.5, 0.62, 58, 24, 7], [C, 12.1, 0.38, 42, 11, 3]]),
  });
  assert.equal(out.t_A.xgFor, 1.6);
  assert.equal(out.t_A.xgAgainst, 0.7);
  assert.equal(out.t_A.shotsInBox, 3);
  assert.equal(out.t_A.setPieceXgFor, 0.2);
  assert.equal(out.t_A.setPieceXgAgainst, 0.1);
  assert.equal(out.t_A.touchesInBox, 24);
  assert.equal(out.t_A.fieldTilt, 62);
  assert.equal(out.t_A.possession, 58);
});

test('averageStats ignore les null et compte les échantillons', () => {
  const { stats, samples } = averageStats([
    { xgFor: 2, ppda: 10 }, { xgFor: 1, ppda: null },
  ]);
  assert.equal(stats.xgFor, 1.5);
  assert.equal(samples.xgFor, 2);
  assert.equal(stats.ppda, 10);
  assert.equal(samples.ppda, 1);
  assert.equal(stats.possession, null);
});

test('buildDataset simulé : moyennes 5 derniers, nombre réel, contexte non disponible', async () => {
  const dataset = await buildDataset({
    fetchJson: mockFetchJson, startDate: '2027-01-02', days: 1, historyDays: 10,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  assert.equal(dataset.source, 'PitchAPI');
  assert.equal(dataset.updatedAt, '2027-01-02T12:00:00.000Z');
  assert.equal(dataset.matches.length, 1);
  const alpha = dataset.teams.find((t) => t.id === 't_A');
  const beta = dataset.teams.find((t) => t.id === 't_B');
  assert.equal(alpha.sampleMatches, 2); // moins de 5 : nombre réel indiqué
  assert.equal(beta.sampleMatches, 1);
  assert.equal(alpha.stats.xgFor, 1.35); // (1,6 domicile + 1,1 extérieur) / 2
  assert.equal(alpha.stats.xgAgainst, 0.75); // adversaires : 0,7 puis 0,8
  assert.equal(alpha.stats.ppda, 9.5); // m_p2 sans advanced : échantillon 1
  assert.equal(alpha.statSamples.ppda, 1);
  assert.equal(beta.stats.ppda, null); // aucun échantillon : null, jamais inventé
  assert.equal(alpha.form[0].result, 'V');
  assert.equal(alpha.form[0].opponentLevel, null);
  assert.equal(dataset.matches[0].context.home.injuries, null);
  assert.equal(dataset.matches[0].context.away.fatigue, null);
});

test('échec réseau : aucun écrasement du fichier valide', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ezwinnerstat-'));
  const out = join(dir, 'matches.json');
  await writeFile(out, '{"valide":true}\n');
  await assert.rejects(buildDataset({
    fetchJson: () => Promise.reject(new Error('quota')),
    startDate: '2027-01-02', days: 1,
  }));
  assert.equal(await readFile(out, 'utf8'), '{"valide":true}\n');
  await writeDatasetAtomic(out, { schemaVersion: 1, source: 'PitchAPI', teams: [], matches: [] });
  assert.match(await readFile(out, 'utf8'), /PitchAPI/);
});

// Audit réel 2027-01-01 : périodes 1ST/2ND/FullTime, grosses occasions
// vides en mi-temps, tirs cadrés présents partout. L'ancien code sommait
// total + mi-temps (cadrés doublés) et empoisonnait big_chances en null.
const statsRealShape = {
  periods: [
    { period: '1ST', groups: [
      { group_name: 'Big chances', items: [{ key: 'big_chances', title: 'Big chances', home: '', away: '', format_type: 'integer' }] },
      { group_name: 'Shots', items: [{ key: 'shots_on_target', title: 'Shots on target', home: '2', away: '1', format_type: 'integer' }] },
    ] },
    { period: '2ND', groups: [
      { group_name: 'Big chances', items: [{ key: 'big_chances', title: 'Big chances', home: '', away: '', format_type: 'integer' }] },
      { group_name: 'Shots', items: [{ key: 'shots_on_target', title: 'Shots on target', home: '2', away: '2', format_type: 'integer' }] },
    ] },
    { period: 'FullTime', groups: [
      { group_name: 'Big chances', items: [{ key: 'big_chances', title: 'Big chances', home: '3', away: '1', format_type: 'integer' }] },
      { group_name: 'Shots', items: [{ key: 'shots_on_target', title: 'Shots on target', home: '4', away: '3', format_type: 'integer' }] },
    ] },
  ],
};

test('extractStatItems : période totale seule, jamais doublée, big_chances lisible', () => {
  const items = extractStatItems(statsRealShape);
  assert.deepEqual(items.get('big_chances'), { home: 3, away: 1 });
  assert.deepEqual(items.get('shots_on_target'), { home: 4, away: 3 }); // pas 8/6
});

test('extractStatItems : alias et titre en secours', () => {
  const items = extractStatItems({ periods: [{ period: 'ALL', groups: [{ group_name: 'Attack', items: [
    { key: 'bigChanceCreated', title: 'Big chances created', home: '2', away: '0', format_type: 'integer' },
    { key: 'unknown_key', title: 'Shots on target', home: '5', away: '2', format_type: 'integer' },
  ] }] }] });
  assert.deepEqual(items.get('big_chances'), { home: 2, away: 0 });
  assert.deepEqual(items.get('shots_on_target'), { home: 5, away: 2 });
});

test('tirs cadrés : Goal/AttemptSaved/sauvé sur la ligne, is_on_target et /stats ignorés', () => {
  const shotsData = { periods: [{ period: 'FullTime', shots: [
    shot('t_A', 'RegularPlay', 0.41, true, false, 'Goal'), // cadré malgré is_on_target false
    shot('t_A', 'RegularPlay', 0.42, true, false, 'AttemptSaved'), // cadré malgré is_on_target false
    shot('t_A', 'RegularPlay', 0.43, true, true, 'Miss', true), // sauvé sur la ligne
    shot('t_A', 'RegularPlay', 0.44, true, true, 'Miss'), // is_on_target seul : ignoré
    shot('t_A', 'RegularPlay', 0.45, true, true, 'AttemptBlocked'), // bloqué : pas cadré
    shot('t_A', 'RegularPlay', 0.46, true, false, 'AttemptSaved', true), // compté une seule fois
    { ...shot('t_A', 'RegularPlay', 0.47, true, true, 'AttemptSaved'), is_blocked: true }, // AttemptSaved bloqué : pas cadré (run 7)
    { ...shot('t_A', 'RegularPlay', 0.48, true, true, 'Miss', true), is_blocked: true }, // sauvé sur la ligne : cadré même bloqué
    shot('t_C', 'RegularPlay', 0.11, true, false, 'Goal'),
    shot('t_C', 'RegularPlay', 0.12, true, true, 'Miss'),
  ] }] };
  // Même une valeur /stats plausible mais différente est ignorée.
  const out = extractMatchTeamStats(played1, {
    statsData: statsFor([1.6, 0.7], [3, 1], [3, 1]),
    shotsData, advancedData: null,
  });
  assert.equal(out.t_A.shotsOnTargetFor, 5);
  assert.equal(out.t_A.shotsOnTargetAgainst, 1);
  // Sans tirs : null, jamais la valeur /stats.
  const noShots = extractMatchTeamStats(played1, {
    statsData: statsFor([1.6, 0.7], [3, 1], [5, 2]),
    shotsData: { periods: [] }, advancedData: null,
  });
  assert.equal(noShots.t_A.shotsOnTargetFor, null);
  assert.equal(noShots.t_A.shotsOnTargetAgainst, null);
});

test('buildDataset : coups d’envoi passés filtrés, ligue majeure prioritaire', async () => {
  const past = { ...upcoming, id: 'm_past', time_utc: '2027-01-02T08:00:00Z' };
  const minor = { ...upcoming, id: 'm_minor', league: { id: 'l_2', name: 'League Two', country: 'England' }, time_utc: '2027-01-02T15:00:00Z' };
  const major = { ...upcoming, id: 'm_major', league: { id: 'l_3', name: 'Premier League', country: 'England' }, time_utc: '2027-01-02T20:00:00Z' };
  const dataset = await buildDataset({
    fetchJson: (path) => path.includes('status=upcoming')
      ? Promise.resolve({ matches: [past, minor, major] })
      : mockFetchJson(path),
    startDate: '2027-01-02', days: 1, historyDays: 10, maxMatches: 1,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  assert.equal(dataset.matches.length, 1);
  assert.equal(dataset.matches[0].id, 'm_major'); // passé exclu, majeure avant mineure
});

test('ligues majeures nom+pays : Premier League égyptienne non prioritaire, LaLiga prioritaire', async () => {
  const egypt = { ...upcoming, id: 'm_egypt', league: { id: 'l_eg', name: 'Premier League', country: 'Egypt' }, time_utc: '2027-01-02T15:00:00Z' };
  const egyptNamed = { ...upcoming, id: 'm_egypt2', league: { id: 'l_eg2', name: 'Egyptian Premier League' }, time_utc: '2027-01-02T16:00:00Z' };
  const laliga = { ...upcoming, id: 'm_laliga', league: { id: 'l_es', name: 'La Liga', country: { name: 'Spain' } }, time_utc: '2027-01-02T21:00:00Z' };
  const dataset = await buildDataset({
    fetchJson: (path) => path.includes('status=upcoming')
      ? Promise.resolve({ matches: [egypt, egyptNamed, laliga] })
      : mockFetchJson(path),
    startDate: '2027-01-02', days: 1, historyDays: 10, maxMatches: 1,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  assert.equal(dataset.matches[0].id, 'm_laliga');
});

test('plafond équilibré : LaLiga, Bundesliga, Ligue 1, Europe gardent leur place', async () => {
  const mk = (id, name, country, hour) => ({
    ...upcoming, id, league: { id: `l_${id}`, name, country },
    time_utc: `2027-01-02T${String(hour).padStart(2, '0')}:00:00Z`,
  });
  const many = [
    ...Array.from({ length: 10 }, (_, i) => mk(`pl${i}`, 'Premier League', 'England', 13 + (i % 8))),
    mk('es1', 'La Liga', 'Spain', 21), mk('de1', 'Bundesliga', 'Germany', 18),
    mk('fr1', 'Ligue 1', 'France', 20), mk('eu1', 'Champions League', 'Europe', 21),
  ];
  const dataset = await buildDataset({
    fetchJson: (path) => path.includes('status=upcoming')
      ? Promise.resolve({ matches: many })
      : mockFetchJson(path),
    startDate: '2027-01-02', days: 1, historyDays: 10, maxMatches: 5,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  const ids = dataset.matches.map((m) => m.id);
  assert.equal(ids.length, 5);
  for (const id of ['es1', 'de1', 'fr1', 'eu1']) assert.ok(ids.includes(id), `${id} présent`);
});

test('tous championnats : hors Europe acceptés après majeures, pays affiché si ambigu', async () => {
  const mk = (id, name, country, hour) => ({
    ...upcoming, id, league: { id: `l_${id}`, name, country },
    time_utc: `2027-01-02T${String(hour).padStart(2, '0')}:00:00Z`,
  });
  const mixed = [
    mk('eg1', 'Premier League', 'Egypt', 15), mk('sa1', 'Saudi Pro League', 'Saudi Arabia', 16),
    mk('au1', 'A-League', 'Australia', 17), mk('il1', "Ligat ha'Al", 'Israel', 18),
    mk('fr9', 'Ligue 1', 'France', 20),
  ];
  const dataset = await buildDataset({
    fetchJson: (path) => path.includes('status=upcoming')
      ? Promise.resolve({ matches: mixed })
      : mockFetchJson(path),
    startDate: '2027-01-02', days: 1, historyDays: 10, maxMatches: 40,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  // Majeure européenne d'abord dans la sélection, puis autres ligues
  // mondiales chronologiquement ; affichage final trié par coup d'envoi.
  assert.deepEqual(dataset.matches.map((m) => m.id), ['eg1', 'sa1', 'au1', 'il1', 'fr9']);
  assert.equal(dataset.matches.find((m) => m.id === 'eg1').league, 'Premier League (Egypt)');
  // Avec un plafond serré, la majeure européenne passe avant les autres.
  const capped = await buildDataset({
    fetchJson: (path) => path.includes('status=upcoming')
      ? Promise.resolve({ matches: mixed })
      : mockFetchJson(path),
    startDate: '2027-01-02', days: 1, historyDays: 10, maxMatches: 2,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  assert.deepEqual(capped.matches.map((m) => m.id), ['eg1', 'fr9']);
});

test('/shots périodes dédupliquées : total seul, jamais total + mi-temps (run 5)', () => {
  const half1 = [shot('t_A', 'FromCorner', 0.2, true, true), shot('t_C', 'RegularPlay', 0.1, false, true)];
  const half2 = [shot('t_A', 'RegularPlay', 0.3, true, false), shot('t_A', 'FreeKick', 0.15, false, true)];
  const duplicated = { periods: [
    { period: '1ST', shots: half1 },
    { period: '2ND', shots: half2 },
    { period: 'FullTime', shots: [...half1, ...half2] },
  ] };
  const out = extractMatchTeamStats(played1, { statsData: null, shotsData: duplicated, advancedData: null });
  assert.equal(out.t_A.shotsOnTargetFor, 2); // pas 4
  assert.equal(out.t_A.shotsOnTargetAgainst, 1); // pas 2
  assert.equal(out.t_A.shotsInBox, 2); // pas 4
  assert.equal(out.t_A.setPieceXgFor, 0.35); // 0,2 + 0,15, pas doublé
  // Sans période totale : somme des deux mi-temps uniquement.
  const halvesOnly = { periods: [
    { period: 'FirstHalf', shots: half1 },
    { period: 'SecondHalf', shots: half2 },
  ] };
  const out2 = extractMatchTeamStats(played1, { statsData: null, shotsData: halvesOnly, advancedData: null });
  assert.equal(out2.t_A.shotsOnTargetFor, 2);
  assert.equal(out2.t_A.shotsInBox, 2);
  assert.equal(out2.t_A.setPieceXgFor, 0.35);
});

test('quotas ligues majeures : aucun monopole Espagne/France, autres ensuite', async () => {
  const mk = (prefix, name, country, count) => Array.from({ length: count }, (_, i) => ({
    ...upcoming, id: `${prefix}${i}`, league: { id: `l_${prefix}`, name, country },
    time_utc: new Date(Date.UTC(2027, 0, 2, 12) + i * 60000).toISOString(),
  }));
  const many = [
    ...mk('es', 'La Liga', 'Spain', 30), ...mk('fr', 'Ligue 1', 'France', 30),
    ...mk('pl', 'Premier League', 'England', 15), ...mk('it', 'Serie A', 'Italy', 15),
    ...mk('de', 'Bundesliga', 'Germany', 15), ...mk('eu', 'Champions League', 'Europe', 15),
    ...mk('ot', 'Eredivisie', 'Netherlands', 20),
  ];
  const dataset = await buildDataset({
    fetchJson: (path) => path.includes('status=upcoming')
      ? Promise.resolve({ matches: many })
      : mockFetchJson(path),
    startDate: '2027-01-02', days: 1, historyDays: 10, maxMatches: 60,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  const count = (prefix) => dataset.matches.filter((m) => m.id.startsWith(prefix)).length;
  assert.equal(dataset.matches.length, 60);
  assert.equal(count('pl'), 10);
  assert.equal(count('es'), 10); // pas 30 : quota, aucun monopole
  assert.equal(count('it'), 9);
  assert.equal(count('de'), 8);
  assert.equal(count('fr'), 8); // pas 30
  assert.equal(count('eu'), 7);
  assert.equal(count('ot'), 8); // autres championnats ensuite
});

test('défauts run 5 : fenêtre 10 jours', async () => {
  const upcomingCalls = [];
  const dataset = await buildDataset({
    fetchJson: (path) => {
      if (path.includes('status=upcoming')) {
        upcomingCalls.push(path);
        return Promise.resolve({ matches: upcomingCalls.length === 1 ? [upcoming] : [] });
      }
      return mockFetchJson(path);
    },
    startDate: '2027-01-02', historyDays: 10,
    now: new Date('2027-01-02T12:00:00Z'),
  });
  assert.equal(upcomingCalls.length, 10);
  assert.equal(dataset.matches.length, 1);
});

// Diagnostic run 7 : étiquettes de période /shots inconnues en réel,
// dédoublonnage par clé composite équipe+minute+coordonnées+xG,
// quelle que soit la période qui répète le tir.
test('dédoublonnage composite : même tir répété sous périodes/ids différents compté une fois', () => {
  const base = shot('t_A', 'FromCorner', 0.2, true, true, 'AttemptSaved');
  const repeatOtherPeriod = { ...base, id: 's_autre_id' }; // même équipe/minute/x/y/xG
  const distinctXg = { ...base, id: 's_distinct_xg', expected_goals: 0.21 };
  const distinctMinute = { ...base, id: 's_distinct_min', minute: 11 };
  const distinctCoords = { ...base, id: 's_distinct_xy', x: 96 };
  const otherTeam = { ...base, id: 's_autre_equipe', team_id: 't_C' };
  const shotsData = { periods: [
    { period: 'ÉtiquetteInconnue1', shots: [base, distinctXg] },
    { period: 'ÉtiquetteInconnue2', shots: [repeatOtherPeriod, distinctMinute, distinctCoords, otherTeam] },
  ] };
  const deduped = extractShots(shotsData);
  assert.equal(deduped.length, 5); // répétition composite retirée, distincts gardés
  const out = extractMatchTeamStats(played1, { statsData: null, shotsData, advancedData: null });
  assert.equal(out.t_A.shotsOnTargetFor, 4); // pas 5 : doublon retiré avant cadrés
  assert.equal(out.t_A.shotsInBox, 4);
  assert.equal(out.t_A.setPieceXgFor, 0.2 + 0.21 + 0.2 + 0.2); // xG CPA sans doublon
});

test('shotsDiagnostics : étiquettes périodes et event_type, comptages seulement', () => {
  const base = shot('t_A', 'RegularPlay', 0.2, true, true, 'AttemptSaved');
  const shotsData = { periods: [
    { period: 'Foo', shots: [base, shot('t_C', 'RegularPlay', 0.1, false, false, 'Miss')] },
    { period: 'Bar', shots: [{ ...base, id: 's_repete' }, { team_id: 't_A', minute: 3, x: 90, y: 30, expected_goals: 0.05 }] },
  ] };
  const d = shotsDiagnostics(shotsData);
  assert.deepEqual(d.periodCounts, { Foo: { periods: 1, shots: 2 }, Bar: { periods: 1, shots: 2 } });
  assert.equal(d.rawShots, 4);
  assert.equal(d.dedupedShots, 3);
  assert.equal(d.eventTypesRaw.AttemptSaved, 2);
  assert.equal(d.eventTypesDeduped.AttemptSaved, 1);
  assert.equal(d.eventTypesRaw['(absent)'], 1);
  assert.equal(d.combos['AttemptSaved | bloqué=non | is_on_target=oui | sauvé_ligne=non'], 1);
  assert.equal(d.combos['Miss | bloqué=non | is_on_target=non | sauvé_ligne=non'], 1);
});

test('buildDataset journalise le diagnostic tirs (comptages seulement)', async () => {
  const lines = [];
  await buildDataset({
    fetchJson: mockFetchJson, startDate: '2027-01-02', days: 1, historyDays: 10,
    now: new Date('2027-01-02T12:00:00Z'), log: (m) => lines.push(m),
  });
  const diagLines = lines.filter((l) => l.startsWith('[diagnostic tirs]'));
  assert.ok(diagLines.length >= 5); // 4 lignes + combos event_type x booléens
  assert.match(diagLines[0], /FirstHalf \(2 période\(s\), 6 tirs\)/);
  assert.match(diagLines[1], /tirs bruts=6, après dédoublonnage composite=6/);
  assert.match(diagLines[2], /event_type brut :/);
  assert.match(diagLines[3], /event_type dédoublonné :/);
  assert.ok(diagLines.some((l) => /combo AttemptSaved \| bloqué=non/.test(l)));
});
