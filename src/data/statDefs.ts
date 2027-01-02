// Les 10 stats de Dawells, dans son ordre de priorité exact, avec ses définitions.
// lowerBetter : plus bas = meilleur (PPDA, valeurs concédées) → barre inversée, dit à l'écran.
import type { TeamStats } from '../types';

export interface StatDef {
  key: keyof TeamStats;
  /** Rang de priorité (1 = la plus importante). Les lignes « pour / contre » partagent le même rang. */
  rank: number;
  label: string;
  /** Définition joueur en une ligne, affichée sous le libellé. */
  hint: string;
  /** Glossaire : explication simple, comment lire la valeur. */
  glossary: string;
  digits: number;
  suffix?: string;
  lowerBetter?: boolean;
}

export const STAT_DEFS: StatDef[] = [
  { key: 'xgFor', rank: 1, label: 'xG créés', hint: 'Qualité des occasions créées (idéalement hors penalties)', digits: 2, glossary: 'Additionne la probabilité de but de chaque tir. 1,50 xG veut dire des occasions qui valent environ un but et demi. Plus c’est haut, plus l’attaque crée du danger.' },
  { key: 'xgAgainst', rank: 1, label: 'xG concédés', hint: 'Qualité des occasions concédées — plus bas, mieux c’est', digits: 2, lowerBetter: true, glossary: 'Même calcul pour les occasions offertes à l’adversaire. Plus c’est bas, plus la défense protège son but.' },
  { key: 'bigChancesFor', rank: 2, label: 'Grosses occasions créées', hint: 'Occasions franches créées, par match', digits: 1, glossary: 'Nombre d’occasions franches créées par match, celles qu’un attaquant doit souvent convertir. Plus c’est haut, mieux c’est.' },
  { key: 'bigChancesAgainst', rank: 2, label: 'Grosses occasions concédées', hint: 'Occasions franches concédées — plus bas, mieux c’est', digits: 1, lowerBetter: true, glossary: 'Occasions franches offertes à l’adversaire par match. Plus c’est bas, mieux c’est.' },
  { key: 'shotsOnTargetFor', rank: 3, label: 'Tirs cadrés', hint: 'Tirs cadrés créés, par match', digits: 1, glossary: 'Tirs qui auraient fini dans le but sans le gardien ou un sauvetage sur la ligne, buts inclus. Les tirs bloqués par un défenseur ne comptent pas.' },
  { key: 'shotsOnTargetAgainst', rank: 3, label: 'Tirs cadrés subis', hint: 'Tirs cadrés subis — plus bas, mieux c’est', digits: 1, lowerBetter: true, glossary: 'Tirs cadrés subis par match. Plus c’est bas, moins le gardien est exposé.' },
  { key: 'shotsInBox', rank: 4, label: 'Tirs dans la surface', hint: 'L’équipe arrive dans les zones dangereuses', digits: 1, glossary: 'Tirs pris dans la surface de réparation. Ils sont en général plus dangereux que les tirs de loin.' },
  { key: 'touchesInBox', rank: 5, label: 'Entrées dans la surface', hint: 'Approché : entrées du ballon dans la surface adverse, par match (touches non fournies par la source)', digits: 1, glossary: 'Entrées du ballon dans la surface adverse par match. La source ne fournit pas les touches, donc c’est une approximation dite telle quelle : elle montre la présence offensive réelle.' },
  { key: 'ppda', rank: 6, label: 'PPDA (pressing)', hint: 'Passes adverses permises par action défensive — plus bas = pressing plus fort', digits: 1, lowerBetter: true, glossary: 'Passes que l’adversaire peut faire avant une action défensive. Exemple : 8 veut dire pressing agressif, 18 veut dire bloc plus passif. Plus bas = pressing plus fort.' },
  { key: 'fieldTilt', rank: 7, label: 'Field tilt', hint: 'Part d’activité dans le dernier tiers : domination territoriale', digits: 0, suffix: ' %', glossary: 'Part de l’activité offensive dans le dernier tiers du terrain. Au-dessus de 50 %, l’équipe joue plus souvent près du but adverse que l’inverse.' },
  { key: 'highRecoveries', rank: 8, label: 'Balles récupérées haut', hint: 'Possessions gagnées à 40 m ou moins du but adverse', digits: 1, glossary: 'Ballons récupérés à 40 mètres ou moins du but adverse. Ils peuvent créer une occasion immédiate, avant que la défense se replace.' },
  { key: 'setPieceXgFor', rank: 9, label: 'xG coups de pied arrêtés', hint: 'xG créé sur corners et coups francs', digits: 2, glossary: 'Danger créé sur corners et coups francs, mesuré en xG. Utile pour repérer les équipes fortes sur phases arrêtées.' },
  { key: 'setPieceXgAgainst', rank: 9, label: 'xG CPA concédé', hint: 'xG concédé sur corners et coups francs — plus bas, mieux c’est', digits: 2, lowerBetter: true, glossary: 'Danger concédé sur corners et coups francs adverses. Plus c’est bas, mieux l’équipe défend ces phases.' },
  { key: 'possession', rank: 10, label: 'Possession', hint: 'Part des livraisons tentées (pass_share), pas le temps de possession ; seule, elle prédit mal le vainqueur', digits: 0, suffix: ' %', glossary: 'Part des livraisons de ballon tentées par l’équipe, pas le temps passé balle au pied. Elle décrit un style de jeu et, seule, prédit mal le vainqueur.' },
];
