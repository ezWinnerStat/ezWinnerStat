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
  digits: number;
  suffix?: string;
  lowerBetter?: boolean;
}

export const STAT_DEFS: StatDef[] = [
  { key: 'xgFor', rank: 1, label: 'xG créés', hint: 'Qualité des occasions créées (idéalement hors penalties)', digits: 2 },
  { key: 'xgAgainst', rank: 1, label: 'xG concédés', hint: 'Qualité des occasions concédées — plus bas, mieux c’est', digits: 2, lowerBetter: true },
  { key: 'bigChancesFor', rank: 2, label: 'Grosses occasions créées', hint: 'Occasions franches créées, par match', digits: 1 },
  { key: 'bigChancesAgainst', rank: 2, label: 'Grosses occasions concédées', hint: 'Occasions franches concédées — plus bas, mieux c’est', digits: 1, lowerBetter: true },
  { key: 'shotsOnTargetFor', rank: 3, label: 'Tirs cadrés', hint: 'Tirs cadrés créés, par match', digits: 1 },
  { key: 'shotsOnTargetAgainst', rank: 3, label: 'Tirs cadrés subis', hint: 'Tirs cadrés subis — plus bas, mieux c’est', digits: 1, lowerBetter: true },
  { key: 'shotsInBox', rank: 4, label: 'Tirs dans la surface', hint: 'L’équipe arrive dans les zones dangereuses', digits: 1 },
  { key: 'touchesInBox', rank: 5, label: 'Entrées dans la surface', hint: 'Approché : entrées du ballon dans la surface adverse, par match (touches non fournies par la source)', digits: 1 },
  { key: 'ppda', rank: 6, label: 'PPDA (pressing)', hint: 'Passes adverses permises par action défensive — plus bas = pressing plus fort', digits: 1, lowerBetter: true },
  { key: 'fieldTilt', rank: 7, label: 'Field tilt', hint: 'Part d’activité dans le dernier tiers : domination territoriale', digits: 0, suffix: ' %' },
  { key: 'highRecoveries', rank: 8, label: 'Balles récupérées haut', hint: 'Possessions gagnées à 40 m ou moins du but adverse', digits: 1 },
  { key: 'setPieceXgFor', rank: 9, label: 'xG coups de pied arrêtés', hint: 'xG créé sur corners et coups francs', digits: 2 },
  { key: 'setPieceXgAgainst', rank: 9, label: 'xG CPA concédé', hint: 'xG concédé sur corners et coups francs — plus bas, mieux c’est', digits: 2, lowerBetter: true },
  { key: 'possession', rank: 10, label: 'Possession', hint: 'Part des livraisons tentées (pass_share), pas le temps de possession ; seule, elle prédit mal le vainqueur', digits: 0, suffix: ' %' },
];
