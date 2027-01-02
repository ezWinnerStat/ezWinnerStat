// Test unitaire du score proportionnel borné (src/lib/score.ts compilé à la volée).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const out = mkdtempSync(join(tmpdir(), 'ezscore-'));
execFileSync('npx', ['tsc', 'src/lib/score.ts', '--outDir', out, '--module', 'commonjs',
  '--target', 'es2022', '--moduleResolution', 'bundler', '--skipLibCheck', '--ignoreConfig'], { stdio: 'pipe' });
const { analyseMatch, hotMatches } = (await import(pathToFileURL(join(out, 'lib/score.js')).href)).default;

const data = JSON.parse(readFileSync(new URL('../public/data/matches.json', import.meta.url), 'utf8'));
const meta = { source: data.source, updatedAt: data.updatedAt };
const byId = new Map(data.teams.map((t) => [t.id, t]));
const now = Date.parse(data.updatedAt) + 60_000; // données fraîches pour la note

test('distribution réelle : borné 20-80, total 100, jamais extrême', () => {
  const scores = [], gaps = [];
  for (const m of data.matches) {
    const a = analyseMatch(meta, byId.get(m.homeId), byId.get(m.awayId), now);
    if (a.homeScore === null) continue;
    assert.equal(a.homeScore + a.awayScore, 100);
    assert.ok(a.homeScore >= 20 && a.homeScore <= 80, `score ${a.homeScore}`);
    scores.push(a.homeScore); gaps.push(a.scoreGap);
  }
  scores.sort((x, y) => x - y); gaps.sort((x, y) => x - y);
  const med = gaps[Math.floor(gaps.length / 2)];
  console.log(`scores ${scores[0]}..${scores.at(-1)}, écart médian ${med}, max ${gaps.at(-1)}, n=${scores.length}`);
  assert.ok(gaps.at(-1) <= 60);
});

test('seuils risque recalibrés 20/10 et feu à 25', () => {
  let modere = 0, eleve = 0, tres = 0;
  for (const m of data.matches) {
    const a = analyseMatch(meta, byId.get(m.homeId), byId.get(m.awayId), now);
    if (!a.risk) continue;
    if (a.scoreGap >= 20) { assert.equal(a.risk.label, 'Modéré'); modere++; }
    else if (a.scoreGap >= 10) { assert.equal(a.risk.label, 'Élevé'); eleve++; }
    else { assert.equal(a.risk.label, 'Très élevé'); tres++; }
  }
  console.log(`risque Modéré ${modere}, Élevé ${eleve}, Très élevé ${tres}`);
  const hot = hotMatches(meta, data.matches, data.teams, Date.parse(data.updatedAt) - 864e5);
  assert.ok(hot.length <= 3);
  for (const h of hot) assert.ok(h.analysis.scoreGap >= 25 && h.analysis.risk);
});

test('domination totale bornée à 80-20, égalité à 50-50', () => {
  const base = structuredClone(data.teams[0]);
  const strong = structuredClone(base), weak = structuredClone(base);
  for (const k of Object.keys(strong.stats)) { strong.stats[k] = 10; weak.stats[k] = 0.01; }
  // lowerBetter inversé par les valeurs : on force le sens via ppda/concédés bas chez strong
  for (const k of ['xgAgainst', 'bigChancesAgainst', 'shotsOnTargetAgainst', 'ppda', 'setPieceXgAgainst']) {
    strong.stats[k] = 0.01; weak.stats[k] = 10;
  }
  const a = analyseMatch(meta, strong, weak, now);
  assert.equal(a.homeScore, 80); assert.equal(a.awayScore, 20);
  const eq = analyseMatch(meta, base, structuredClone(base), now);
  assert.equal(eq.homeScore, 50); assert.equal(eq.scoreGap, 0);
});
