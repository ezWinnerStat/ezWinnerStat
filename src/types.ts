// Types partagés de l'application.
// Règle d'or : une stat absente vaut null et s'affiche « Non disponible ».
// On n'invente jamais une valeur pour remplir un trou.

export interface TeamStats {
  /** 1. xG créés par match (moyenne) */
  xgFor: number | null;
  /** 1. xG concédés par match (moyenne) */
  xgAgainst: number | null;
  /** 2. Grosses occasions créées / concédées par match */
  bigChancesFor: number | null;
  bigChancesAgainst: number | null;
  /** 3. Tirs cadrés créés / subis par match */
  shotsOnTargetFor: number | null;
  shotsOnTargetAgainst: number | null;
  /** 4. Tirs dans la surface par match */
  shotsInBox: number | null;
  /** 5. Touches dans la surface adverse par match */
  touchesInBox: number | null;
  /** 6. PPDA : passes adverses par action défensive (plus bas = pressing plus intense) */
  ppda: number | null;
  /** 7. Field tilt : part des touches dans le dernier tiers, en % */
  fieldTilt: number | null;
  /** 8. Balles récupérées haut par match */
  highRecoveries: number | null;
  /** 9. xG coups de pied arrêtés créé / concédé par match */
  setPieceXgFor: number | null;
  setPieceXgAgainst: number | null;
  /** 10. Possession moyenne, en % */
  possession: number | null;
}

export type Result = 'V' | 'N' | 'D';

export interface FormMatch {
  opponent: string;
  /** Niveau de l'adversaire ; null quand la source ne le fournit pas. */
  opponentLevel: 'Élevé' | 'Moyen' | 'Faible' | null;
  home: boolean;
  scoreFor: number;
  scoreAgainst: number;
  result: Result;
}

export interface Team {
  id: string;
  name: string;
  short: string;
  league: string;
  /** Couleur d'identité du club (pastille), pas une couleur d'accent UI. */
  color: string;
  stats: TeamStats;
  /** Nombre réel de matchs joués utilisés pour les moyennes (0 à 5). */
  sampleMatches?: number;
  /** Échantillon réel par stat : une moyenne peut reposer sur moins de matchs. */
  statSamples?: Partial<Record<keyof TeamStats, number>>;
  /** Derniers matchs joués, du plus récent au plus ancien. */
  form: FormMatch[];
}

export interface MatchContext {
  /** null = la source ne fournit pas l'information, jamais « aucune ». */
  injuries: string[] | null;
  suspensions: string[] | null;
  fatigue: string | null;
  venue: string;
}

/** Provenance du jeu de données affiché : source et date de mise à jour. */
export interface DataMeta {
  source: string;
  updatedAt: string;
}

export interface Match {
  id: string;
  league: string;
  /** Coup d'envoi ISO 8601, ou null si la source ne le fournit pas. */
  kickoff: string | null;
  homeId: string;
  awayId: string;
  context: { home: MatchContext; away: MatchContext };
}
