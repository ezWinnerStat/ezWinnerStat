# ezWinnerStat

Application d'analyse de matchs de football : comparaison de deux équipes sur
10 statistiques priorisées (xG pour/contre, grosses occasions, tirs cadrés,
tirs dans la surface, touches dans la surface adverse, PPDA, field tilt,
balles récupérées haut, xG coups de pied arrêtés, possession), avec contexte
(blessures, suspensions, fatigue, domicile/extérieur, niveau des adversaires).

> ⚠️ **Données de démonstration** : les chiffres actuels sont fictifs et
> indiqués comme tels dans l'interface. Les analyses sont des indications,
> jamais une promesse de vainqueur. Une stat absente s'affiche
> « Non disponible » : rien n'est inventé.

## Stack

React + TypeScript + Tailwind CSS, build statique Vite, routage par hash et
chemins relatifs (compatible GitHub Pages en sous-dossier).
Style sombre inspiré iOS, panneaux verre translucide, une couleur d'accent,
animations 200-300 ms. Mobile d'abord (onglets en bas), ordinateur en barre
latérale.

## Lancer en local

```bash
npm install
npm run dev      # développement
npm run build    # vérification TypeScript + build dans dist/
npm run preview  # prévisualiser le build
```

## Arborescence

```
src/
  App.tsx                 navigation, routage hash, favoris/réglages persistés
  types.ts                types (stat absente = null → « Non disponible »)
  data/
    demo.ts               données fictives clairement indiquées
    statDefs.ts           les 10 stats, ordre et définitions de Dawells
  services/
    statsService.ts       interface de données, implémentation démo
  components/ui.tsx       composants partagés (badge démo, forme, étoile…)
  screens/                Accueil, Match, Équipe, Favoris, Réglages
captures/                 captures de vérification mobile + ordinateur
test-parcours.mjs         parcours cliqué automatisé (Playwright)
```

## Brancher une vraie API

Remplacer l'implémentation dans `src/services/statsService.ts` en gardant
l'interface `StatsService` : les écrans ne changent pas.
**Aucune clé secrète dans le code du navigateur** (elle serait publique) :
une API à clé passera par un petit serveur/proxy qui garde la clé côté serveur.

## Publier sur GitHub Pages

1. Créer le dépôt `ezWinnerStat` dans l'organisation GitHub de l'entreprise
   (public, vide).
2. Pousser ce code sur la branche `main`.
3. Builder : `npm run build`, puis publier le contenu de `dist/` — soit via
   GitHub Actions (workflow Pages officiel pour Vite), soit en poussant `dist/`
   sur une branche `gh-pages`.
4. Dans le dépôt : Settings → Pages → source = la branche publiée.
5. Vérifier l'adresse en ligne et le parcours complet avant d'annoncer.

## État v1 (2027-01-01)

- 5 écrans fonctionnels, recherche, favoris persistés, réglages thème
  sombre/clair et taille du texte.
- 8 équipes et 6 matchs de démonstration, forme 5/10 matchs.
- Vérifié : build TypeScript sans erreur, parcours cliqué automatisé
  (recherche, match, favori, réglages, persistance), captures mobile
  portrait et ordinateur, aucun scroll horizontal mobile.
- Reste : organisation GitHub exacte à confirmer, vraie API de stats à
  choisir et brancher, test sur Galaxy A15 réel après publication.
