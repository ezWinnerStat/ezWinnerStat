// Les 10 stats de Dawells, dans son ordre de priorité exact, avec ses définitions.
// lowerBetter : plus bas = meilleur (PPDA, valeurs concédées) → barre inversée, dit à l'écran.
import type { TeamStats } from '../types';

export interface StatDef {
  key: keyof TeamStats;
  label: string;
  /** Définition joueur en une ligne, affichée sous le libellé. */
  hint: string;
  digits: number;
  suffix?: string;
  lowerBetter?: boolean;
}

export const STAT_DEFS: StatDef[] = [
  { key: 'xgFor', label: 'xG créés', hint: 'Qualité des occasions créées (idéalement hors penalties)', digits: 2 },
  { key: 'xgAgainst', label: 'xG concédés', hint: 'Qualité des occasions concédées — plus bas, mieux c’est', digits: 2, lowerBetter: true },
  { key: 'bigChancesFor', label: 'Grosses occasions créées', hint: 'Occasions franches créées, par match', digits: 1 },
  { key: 'bigChancesAgainst', label: 'Grosses occasions concédées', hint: 'Occasions franches concédées — plus bas, mieux c’est', digits: 1, lowerBetter: true },
  { key: 'shotsOnTargetFor', label: 'Tirs cadrés', hint: 'Tirs cadrés créés, par match', digits: 1 },
  { key: 'shotsOnTargetAgainst', label: 'Tirs cadrés subis', hint: 'Tirs cadrés subis — plus bas, mieux c’est', digits: 1, lowerBetter: true },
  { key: 'shotsInBox', label: 'Tirs dans la surface', hint: 'L’équipe arrive dans les zones dangereuses', digits: 1 },
  { key: 'touchesInBox', label: 'Touches surface adverse', hint: 'Pression offensive réelle, par match', digits: 1 },
  { key: 'ppda', label: 'PPDA (pressing)', hint: 'Passes adverses permises par action défensive — plus bas = pressing plus fort', digits: 1, lowerBetter: true },
  { key: 'fieldTilt', label: 'Field tilt', hint: 'Part des passes dans le dernier tiers : domination territoriale', digits: 0, suffix: ' %' },
  { key: 'highRecoveries', label: 'Balles récupérées haut', hint: 'Surtout celles qui mènent à un tir', digits: 1 },
  { key: 'setPieceXgFor', label: 'xG coups de pied arrêtés', hint: 'xG créé sur corners et coups francs', digits: 2 },
  { key: 'setPieceXgAgainst', label: 'xG CPA concédé', hint: 'xG concédé sur corners et coups francs — plus bas, mieux c’est', digits: 2, lowerBetter: true },
  { key: 'possession', label: 'Possession', hint: 'Style de jeu : seule, elle prédit mal le vainqueur', digits: 0, suffix: ' %' },
];
