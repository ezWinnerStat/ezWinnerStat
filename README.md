# ezWinnerStat

Application d'analyse de matchs de football : comparaison de deux équipes sur
10 statistiques priorisées (xG pour/contre, grosses occasions, tirs cadrés,
tirs dans la surface, entrées dans la surface, PPDA, field tilt,
balles récupérées haut, xG coups de pied arrêtés, possession).

Les analyses sont des indications, jamais une promesse de vainqueur.
Une stat absente s'affiche « Non disponible » : rien n'est inventé.

## Données réelles

Source : PitchAPI. Le script `scripts/fetch-matches.mjs` récupère les matchs
à venir, prend les 5 derniers matchs joués de chaque équipe, calcule les
moyennes (« concédé » = valeur de l'adversaire dans le même match) et écrit
`public/data/matches.json` avec la source et la date de mise à jour.
L'app lit ce fichier ; sans lui, elle affiche une erreur explicite, sans
repli sur des données fictives.

Limites honnêtes de la source, dites dans l'app :

- Touches dans la surface : absentes, approchées par les entrées du ballon
  dans la surface (`box_entries`).
- Balles récupérées haut : possessions gagnées à 40 m ou moins du but
  adverse (`high_turnovers`), sans le « menant à un tir ».
- xG coups de pied arrêtés : calculé depuis les tirs filtrés par situation
  (corner, coup franc, touche CPA).
- Possession : part des livraisons tentées (`pass_share`), pas le temps.
- Blessures, suspensions, fatigue, niveau des adversaires : non fournis,
  affichés « Non disponible », jamais « aucune ».

### Lancer la récupération

La clé est lue uniquement depuis la variable d'environnement `PITCH_KEY`,
jamais dans le code, les journaux ou le site :

```bash
PITCH_KEY=… npm run data
# options : --date AAAA-MM-JJ --days 10 --max-matches 60 --history-days 120
npm run test:data   # tests sur réponses simulées, sans clé
```

En cas d'erreur ou de limite, le script s'arrête sans écraser un
`matches.json` valide existant.

### Secret GitHub et automatisation

Dépôt GitHub → Settings → Secrets and variables → Actions →
New repository secret → nom `PITCH_KEY`, valeur la clé PitchAPI →
Add secret. Ne jamais coller la clé dans un chat, un commit ou le site.

## Stack

React + TypeScript + Tailwind CSS, build statique Vite, routage par hash et
chemins relatifs (compatible GitHub Pages en sous-dossier).
Fond noir pur, texte blanc, verre translucide type Liquid Glass.
Mobile d'abord : 3 pages balayables Matchs / Favoris / Infos synchronisées
avec la barre d'onglets ; ordinateur en barre latérale. PWA installable.

## Lancer en local

```bash
npm install
npm run dev      # développement
npm run build    # vérification TypeScript + build dans dist/
npm run preview  # prévisualiser le build
```

## Arborescence

```
scripts/
  fetch-matches.mjs       récupération PitchAPI → public/data/matches.json
  fetch-matches.test.mjs  tests sur réponses simulées
public/data/matches.json  données générées (absent tant que le script n'a pas tourné)
src/
  App.tsx                 navigation, chargement/erreur, favoris/réglages
  types.ts                types (stat absente = null → « Non disponible »)
  data/statDefs.ts        les 10 stats, ordre et définitions
  services/statsService.ts lecture validée de matches.json, aucun repli fictif
  components/             IosShell (balayage), ui, effets
  screens/                Accueil, Match, Équipe, Favoris, Infos, Réglages
test-parcours.mjs         test navigateur du parcours (local)
```

## Publication

`main` : code source. `gh-pages` : site publié
(https://ezwinnerstat.github.io/ezWinnerStat/).
Le workflow « Données PitchAPI » met à jour `matches.json` chaque jour
(11h15 UTC) et à la demande ; la publication du site reste manuelle
(build poussé sur `gh-pages`, cache du service worker bumpé).
