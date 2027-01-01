// ⚠️ DONNÉES DE DÉMONSTRATION — fictives, pour valider l'interface.
// Elles ne décrivent aucun match réel. Le branchement d'une vraie API se fera
// dans src/services/statsService.ts sans toucher aux écrans.
import type { Match, Team } from '../types';

export const DEMO_TEAMS: Team[] = [
  {
    id: 'real', name: 'Real Madrid', short: 'RMA', league: 'Liga', color: '#f5c542',
    stats: { xgFor: 2.31, xgAgainst: 0.98, bigChancesFor: 3.4, bigChancesAgainst: 1.4, shotsOnTargetFor: 6.8, shotsOnTargetAgainst: 3.2, shotsInBox: 11.2, touchesInBox: 32.5, ppda: 9.8, fieldTilt: 62, highRecoveries: 8.1, setPieceXgFor: 0.34, setPieceXgAgainst: 0.22, possession: 61 },
    form: [
      { opponent: 'Séville', opponentLevel: 'Moyen', home: true, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Atlético', opponentLevel: 'Élevé', home: false, scoreFor: 1, scoreAgainst: 1, result: 'N' },
      { opponent: 'Betis', opponentLevel: 'Moyen', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Barcelone', opponentLevel: 'Élevé', home: false, scoreFor: 2, scoreAgainst: 1, result: 'V' },
      { opponent: 'Getafe', opponentLevel: 'Faible', home: true, scoreFor: 4, scoreAgainst: 0, result: 'V' },
      { opponent: 'Valence', opponentLevel: 'Moyen', home: false, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Villarreal', opponentLevel: 'Moyen', home: true, scoreFor: 3, scoreAgainst: 2, result: 'V' },
      { opponent: 'Athletic', opponentLevel: 'Élevé', home: false, scoreFor: 0, scoreAgainst: 1, result: 'D' },
      { opponent: 'Osasuna', opponentLevel: 'Faible', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Celta', opponentLevel: 'Faible', home: false, scoreFor: 3, scoreAgainst: 1, result: 'V' },
    ],
  },
  {
    id: 'barca', name: 'FC Barcelone', short: 'BAR', league: 'Liga', color: '#a50044',
    stats: { xgFor: 2.48, xgAgainst: 1.12, bigChancesFor: 3.9, bigChancesAgainst: 1.8, shotsOnTargetFor: 7.1, shotsOnTargetAgainst: 3.8, shotsInBox: 12.4, touchesInBox: 36.8, ppda: 8.6, fieldTilt: 68, highRecoveries: 9.6, setPieceXgFor: 0.28, setPieceXgAgainst: 0.26, possession: 66 },
    form: [
      { opponent: 'Valence', opponentLevel: 'Moyen', home: true, scoreFor: 4, scoreAgainst: 1, result: 'V' },
      { opponent: 'Real Madrid', opponentLevel: 'Élevé', home: true, scoreFor: 1, scoreAgainst: 2, result: 'D' },
      { opponent: 'Séville', opponentLevel: 'Moyen', home: false, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Atlético', opponentLevel: 'Élevé', home: true, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Betis', opponentLevel: 'Moyen', home: false, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Getafe', opponentLevel: 'Faible', home: true, scoreFor: 5, scoreAgainst: 0, result: 'V' },
      { opponent: 'Athletic', opponentLevel: 'Élevé', home: false, scoreFor: 1, scoreAgainst: 0, result: 'V' },
      { opponent: 'Villarreal', opponentLevel: 'Moyen', home: true, scoreFor: 3, scoreAgainst: 3, result: 'N' },
      { opponent: 'Osasuna', opponentLevel: 'Faible', home: false, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Celta', opponentLevel: 'Faible', home: true, scoreFor: 4, scoreAgainst: 2, result: 'V' },
    ],
  },
  {
    id: 'city', name: 'Manchester City', short: 'MCI', league: 'Premier League', color: '#6cabdd',
    stats: { xgFor: 2.42, xgAgainst: 0.91, bigChancesFor: 3.6, bigChancesAgainst: 1.2, shotsOnTargetFor: 6.5, shotsOnTargetAgainst: 2.9, shotsInBox: 11.8, touchesInBox: 38.2, ppda: 9.1, fieldTilt: 70, highRecoveries: 8.8, setPieceXgFor: 0.31, setPieceXgAgainst: 0.2, possession: 67 },
    form: [
      { opponent: 'Arsenal', opponentLevel: 'Élevé', home: true, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Chelsea', opponentLevel: 'Élevé', home: false, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Brighton', opponentLevel: 'Moyen', home: true, scoreFor: 4, scoreAgainst: 0, result: 'V' },
      { opponent: 'Liverpool', opponentLevel: 'Élevé', home: false, scoreFor: 1, scoreAgainst: 1, result: 'N' },
      { opponent: 'Fulham', opponentLevel: 'Moyen', home: true, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Newcastle', opponentLevel: 'Moyen', home: false, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Tottenham', opponentLevel: 'Élevé', home: true, scoreFor: 4, scoreAgainst: 2, result: 'V' },
      { opponent: 'West Ham', opponentLevel: 'Faible', home: false, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Everton', opponentLevel: 'Faible', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Aston Villa', opponentLevel: 'Moyen', home: false, scoreFor: 1, scoreAgainst: 2, result: 'D' },
    ],
  },
  {
    id: 'arsenal', name: 'Arsenal', short: 'ARS', league: 'Premier League', color: '#ef0107',
    stats: { xgFor: 2.05, xgAgainst: 0.84, bigChancesFor: 3.1, bigChancesAgainst: 1.1, shotsOnTargetFor: 5.9, shotsOnTargetAgainst: 2.7, shotsInBox: 10.6, touchesInBox: 31.4, ppda: 10.4, fieldTilt: 64, highRecoveries: 7.9, setPieceXgFor: 0.47, setPieceXgAgainst: 0.18, possession: 59 },
    form: [
      { opponent: 'Man City', opponentLevel: 'Élevé', home: false, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Liverpool', opponentLevel: 'Élevé', home: true, scoreFor: 2, scoreAgainst: 1, result: 'V' },
      { opponent: 'Tottenham', opponentLevel: 'Élevé', home: false, scoreFor: 1, scoreAgainst: 0, result: 'V' },
      { opponent: 'Chelsea', opponentLevel: 'Élevé', home: true, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Brighton', opponentLevel: 'Moyen', home: false, scoreFor: 1, scoreAgainst: 1, result: 'N' },
      { opponent: 'Newcastle', opponentLevel: 'Moyen', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Fulham', opponentLevel: 'Moyen', home: false, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'West Ham', opponentLevel: 'Faible', home: true, scoreFor: 4, scoreAgainst: 1, result: 'V' },
      { opponent: 'Everton', opponentLevel: 'Faible', home: false, scoreFor: 1, scoreAgainst: 0, result: 'V' },
      { opponent: 'Aston Villa', opponentLevel: 'Moyen', home: true, scoreFor: 2, scoreAgainst: 2, result: 'N' },
    ],
  },
  {
    id: 'psg', name: 'Paris Saint-Germain', short: 'PSG', league: 'Ligue 1', color: '#004170',
    stats: { xgFor: 2.55, xgAgainst: 0.88, bigChancesFor: 4.1, bigChancesAgainst: 1.3, shotsOnTargetFor: 7.4, shotsOnTargetAgainst: 3.0, shotsInBox: 12.9, touchesInBox: 35.6, ppda: 8.9, fieldTilt: 67, highRecoveries: 9.2, setPieceXgFor: 0.26, setPieceXgAgainst: 0.21, possession: 65 },
    form: [
      { opponent: 'Marseille', opponentLevel: 'Élevé', home: true, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Monaco', opponentLevel: 'Élevé', home: false, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Lille', opponentLevel: 'Moyen', home: true, scoreFor: 4, scoreAgainst: 1, result: 'V' },
      { opponent: 'Lyon', opponentLevel: 'Moyen', home: false, scoreFor: 3, scoreAgainst: 2, result: 'V' },
      { opponent: 'Nice', opponentLevel: 'Moyen', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Rennes', opponentLevel: 'Moyen', home: false, scoreFor: 1, scoreAgainst: 1, result: 'N' },
      { opponent: 'Lens', opponentLevel: 'Moyen', home: true, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Nantes', opponentLevel: 'Faible', home: false, scoreFor: 4, scoreAgainst: 0, result: 'V' },
      { opponent: 'Toulouse', opponentLevel: 'Faible', home: true, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Brest', opponentLevel: 'Faible', home: false, scoreFor: 2, scoreAgainst: 1, result: 'V' },
    ],
  },
  {
    id: 'om', name: 'Olympique de Marseille', short: 'OM', league: 'Ligue 1', color: '#2faee0',
    // Cas volontaire : PPDA et field tilt absents → affichage « Non disponible » prouvé à l'écran.
    stats: { xgFor: 1.72, xgAgainst: 1.28, bigChancesFor: 2.6, bigChancesAgainst: 2.2, shotsOnTargetFor: 5.1, shotsOnTargetAgainst: 4.6, shotsInBox: 9.3, touchesInBox: 26.1, ppda: null, fieldTilt: null, highRecoveries: 7.4, setPieceXgFor: 0.38, setPieceXgAgainst: 0.34, possession: 54 },
    form: [
      { opponent: 'PSG', opponentLevel: 'Élevé', home: false, scoreFor: 0, scoreAgainst: 3, result: 'D' },
      { opponent: 'Monaco', opponentLevel: 'Élevé', home: true, scoreFor: 2, scoreAgainst: 1, result: 'V' },
      { opponent: 'Lille', opponentLevel: 'Moyen', home: false, scoreFor: 1, scoreAgainst: 1, result: 'N' },
      { opponent: 'Lyon', opponentLevel: 'Moyen', home: true, scoreFor: 3, scoreAgainst: 2, result: 'V' },
      { opponent: 'Nice', opponentLevel: 'Moyen', home: false, scoreFor: 0, scoreAgainst: 2, result: 'D' },
      { opponent: 'Rennes', opponentLevel: 'Moyen', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Lens', opponentLevel: 'Moyen', home: false, scoreFor: 1, scoreAgainst: 0, result: 'V' },
      { opponent: 'Nantes', opponentLevel: 'Faible', home: true, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Toulouse', opponentLevel: 'Faible', home: false, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Brest', opponentLevel: 'Faible', home: true, scoreFor: 4, scoreAgainst: 1, result: 'V' },
    ],
  },
  {
    id: 'bayern', name: 'Bayern Munich', short: 'BAY', league: 'Bundesliga', color: '#dc052d',
    stats: { xgFor: 2.61, xgAgainst: 1.05, bigChancesFor: 4.3, bigChancesAgainst: 1.6, shotsOnTargetFor: 7.8, shotsOnTargetAgainst: 3.6, shotsInBox: 13.5, touchesInBox: 37.9, ppda: 9.4, fieldTilt: 69, highRecoveries: 8.6, setPieceXgFor: 0.33, setPieceXgAgainst: 0.25, possession: 64 },
    form: [
      { opponent: 'Dortmund', opponentLevel: 'Élevé', home: true, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Leverkusen', opponentLevel: 'Élevé', home: false, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Leipzig', opponentLevel: 'Moyen', home: true, scoreFor: 5, scoreAgainst: 1, result: 'V' },
      { opponent: 'Stuttgart', opponentLevel: 'Moyen', home: false, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Francfort', opponentLevel: 'Moyen', home: true, scoreFor: 4, scoreAgainst: 2, result: 'V' },
      { opponent: 'Wolfsburg', opponentLevel: 'Faible', home: false, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Fribourg', opponentLevel: 'Faible', home: true, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Mönchengladbach', opponentLevel: 'Faible', home: false, scoreFor: 1, scoreAgainst: 2, result: 'D' },
      { opponent: 'Hoffenheim', opponentLevel: 'Faible', home: true, scoreFor: 4, scoreAgainst: 1, result: 'V' },
      { opponent: 'Brême', opponentLevel: 'Faible', home: false, scoreFor: 3, scoreAgainst: 2, result: 'V' },
    ],
  },
  {
    id: 'inter', name: 'Inter Milan', short: 'INT', league: 'Serie A', color: '#0068a8',
    stats: { xgFor: 1.94, xgAgainst: 0.79, bigChancesFor: 2.9, bigChancesAgainst: 1.0, shotsOnTargetFor: 5.6, shotsOnTargetAgainst: 2.5, shotsInBox: 10.1, touchesInBox: 28.7, ppda: 11.2, fieldTilt: 58, highRecoveries: 6.8, setPieceXgFor: 0.41, setPieceXgAgainst: 0.17, possession: 57 },
    form: [
      { opponent: 'Juventus', opponentLevel: 'Élevé', home: true, scoreFor: 2, scoreAgainst: 1, result: 'V' },
      { opponent: 'Naples', opponentLevel: 'Élevé', home: false, scoreFor: 1, scoreAgainst: 1, result: 'N' },
      { opponent: 'AC Milan', opponentLevel: 'Élevé', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Atalanta', opponentLevel: 'Moyen', home: false, scoreFor: 3, scoreAgainst: 1, result: 'V' },
      { opponent: 'Roma', opponentLevel: 'Moyen', home: true, scoreFor: 1, scoreAgainst: 0, result: 'V' },
      { opponent: 'Lazio', opponentLevel: 'Moyen', home: false, scoreFor: 2, scoreAgainst: 2, result: 'N' },
      { opponent: 'Bologne', opponentLevel: 'Moyen', home: true, scoreFor: 2, scoreAgainst: 0, result: 'V' },
      { opponent: 'Fiorentina', opponentLevel: 'Moyen', home: false, scoreFor: 0, scoreAgainst: 1, result: 'D' },
      { opponent: 'Torino', opponentLevel: 'Faible', home: true, scoreFor: 3, scoreAgainst: 0, result: 'V' },
      { opponent: 'Udinese', opponentLevel: 'Faible', home: false, scoreFor: 2, scoreAgainst: 1, result: 'V' },
    ],
  },
];

export const DEMO_MATCHES: Match[] = [
  {
    id: 'm1', league: 'Liga', kickoff: 'Sam. 21h00', homeId: 'real', awayId: 'barca',
    context: {
      home: { injuries: ['Défenseur central titulaire (démo)'], suspensions: [], fatigue: '3e match en 8 jours (démo)', venue: 'Domicile, stade plein' },
      away: { injuries: [], suspensions: ['Milieu défensif suspendu (démo)'], fatigue: 'Semaine complète de repos (démo)', venue: 'Extérieur' },
    },
  },
  {
    id: 'm2', league: 'Premier League', kickoff: 'Dim. 17h30', homeId: 'city', awayId: 'arsenal',
    context: {
      home: { injuries: [], suspensions: [], fatigue: 'Rotation possible après l’Europe (démo)', venue: 'Domicile' },
      away: { injuries: ['Ailier droit incertain (démo)'], suspensions: [], fatigue: 'Repos depuis 6 jours (démo)', venue: 'Extérieur' },
    },
  },
  {
    id: 'm3', league: 'Ligue 1', kickoff: 'Dim. 20h45', homeId: 'psg', awayId: 'om',
    context: {
      home: { injuries: [], suspensions: [], fatigue: 'Effectif au complet (démo)', venue: 'Domicile' },
      away: { injuries: ['Gardien remplaçant titularisé (démo)'], suspensions: ['Latéral gauche suspendu (démo)'], fatigue: 'Déplacement européen jeudi (démo)', venue: 'Extérieur, parcage plein' },
    },
  },
  {
    id: 'm4', league: 'Ligue des champions', kickoff: 'Mar. 21h00', homeId: 'bayern', awayId: 'inter',
    context: {
      home: { injuries: ['Avant-centre ménagé (démo)'], suspensions: [], fatigue: '2 jours de repos seulement (démo)', venue: 'Domicile' },
      away: { injuries: [], suspensions: [], fatigue: 'Semaine normale (démo)', venue: 'Extérieur' },
    },
  },
  {
    id: 'm5', league: 'Liga', kickoff: 'Lun. 21h00', homeId: 'barca', awayId: 'real',
    context: {
      home: { injuries: [], suspensions: [], fatigue: 'Retour de trêve (démo)', venue: 'Domicile' },
      away: { injuries: ['Milieu créatif incertain (démo)'], suspensions: [], fatigue: 'Retour de trêve (démo)', venue: 'Extérieur' },
    },
  },
  {
    id: 'm6', league: 'Serie A', kickoff: 'Sam. 18h00', homeId: 'inter', awayId: 'psg',
    context: {
      home: { injuries: [], suspensions: ['Défenseur central suspendu (démo)'], fatigue: '3e match en 9 jours (démo)', venue: 'Domicile' },
      away: { injuries: [], suspensions: [], fatigue: 'Repos depuis 5 jours (démo)', venue: 'Extérieur' },
    },
  },
];
