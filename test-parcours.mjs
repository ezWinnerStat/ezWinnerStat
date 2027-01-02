// Parcours cliqué + captures ezWinnerStat (mobile portrait + ordinateur).
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const exe = fs.readdirSync(process.env.HOME + '/.cache/ms-playwright')
  .filter((d) => d.startsWith('chromium-')).sort().pop();
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/${exe}/chrome-linux64/chrome`,
  args: ['--no-sandbox'],
});
const out = process.env.HOME + '/workspace/ezwinnerstat/captures';
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (name, ok) => { checks.push(`${ok ? '✅' : '❌'} ${name}`); if (!ok) process.exitCode = 1; };

// --- Mobile portrait (format Galaxy A15) ---
const mob = await browser.newPage({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
mob.on('pageerror', (e) => check('aucune erreur JS mobile: ' + e.message, false));
await mob.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await mob.waitForTimeout(400);
check('accueil: badge démo visible', await mob.getByText('Données de démonstration').first().isVisible());
check('accueil: 6 matchs', (await mob.getByText('Comparer les 10 stats').count()) === 6);
await mob.screenshot({ path: out + '/mobile-accueil.png' });

// Recherche
await mob.getByLabel('Rechercher une équipe ou une ligue').fill('marseille');
await mob.waitForTimeout(300);
check('recherche marseille: 1 match', (await mob.getByText('Comparer les 10 stats').count()) === 1);
await mob.getByLabel('Effacer la recherche').click();

// Favori depuis l'accueil
await mob.getByLabel('Ajouter Real Madrid aux favoris').first().click();
await mob.waitForTimeout(200);

// Ouvrir le match PSG-OM (prouve « Non disponible » PPDA/field tilt)
await mob.getByLabel(/Analyser Paris Saint-Germain/).click();
await mob.waitForTimeout(500);
check('match: mention indication', await mob.getByText('Indication, pas une promesse').isVisible());
check('match: Non disponible affiché', (await mob.getByText('Non disponible').count()) >= 2);
check('match: PPDA sens dit', await mob.getByText(/plus bas = pressing plus fort/).isVisible());
check('match: possession honnête', await mob.getByText(/prédit mal le vainqueur/).isVisible());
check('match: aucun lien', (await mob.locator('a').count()) === 0);
await mob.screenshot({ path: out + '/mobile-match.png' });
await mob.evaluate(() => window.scrollTo(0, 900));
await mob.waitForTimeout(300);
await mob.screenshot({ path: out + '/mobile-match-stats.png' });

// Équipe + forme 10
await mob.evaluate(() => { location.hash = '#/equipe/real'; });
await mob.waitForTimeout(400);
await mob.getByRole('tab', { name: '10 matchs' }).click();
await mob.waitForTimeout(300);
check('équipe: forme 10 affichée', await mob.getByText('Adversaire de niveau').first().isVisible());
await mob.screenshot({ path: out + '/mobile-equipe.png' });

// Favoris persistés
await mob.evaluate(() => { location.hash = '#/favoris'; });
await mob.waitForTimeout(400);
check('favoris: Real Madrid présent', await mob.getByText('Real Madrid').first().isVisible());
await mob.reload({ waitUntil: 'networkidle' });
await mob.waitForTimeout(400);
check('favoris: persisté après rechargement', await mob.getByText('Real Madrid').first().isVisible());

// Réglages thème clair + grand texte
await mob.evaluate(() => { location.hash = '#/reglages'; });
await mob.waitForTimeout(300);
await mob.getByRole('radio', { name: /Clair/ }).click();
await mob.getByRole('radio', { name: 'Grand' }).click();
await mob.waitForTimeout(300);
check('réglages: thème clair appliqué', await mob.evaluate(() => document.documentElement.classList.contains('light')));
await mob.screenshot({ path: out + '/mobile-reglages-clair.png' });

// Scroll horizontal mobile
const overflow = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
check(`aucun scroll horizontal mobile (dépassement ${overflow}px)`, overflow <= 0);
await mob.close();

// --- Ordinateur ---
const desk = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await desk.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await desk.waitForTimeout(400);
check('ordinateur: barre latérale visible', await desk.locator('aside').isVisible());
await desk.screenshot({ path: out + '/ordinateur-accueil.png' });
await desk.evaluate(() => { location.hash = '#/match/m1'; });
await desk.waitForTimeout(500);
await desk.screenshot({ path: out + '/ordinateur-match.png' });
await desk.evaluate(() => { location.hash = '#/equipe/barca'; });
await desk.waitForTimeout(400);
await desk.screenshot({ path: out + '/ordinateur-equipe.png' });

await browser.close();
console.log(checks.join('\n'));
