// Service de données : interface unique entre l'UI et la source de stats.
// Aujourd'hui : implémentation de démonstration (données fictives locales).
// Demain : brancher une vraie API ici, sans modifier les écrans.
// ⚠️ Aucune clé secrète dans le code client : une clé lisible par le navigateur
// est publique. Une vraie API à clé passera par un petit serveur/proxy.
import { DEMO_MATCHES, DEMO_TEAMS } from '../data/demo';
import type { Match, Team } from '../types';

export interface StatsService {
  /** true quand les données sont fictives : l'UI doit l'indiquer à l'écran. */
  readonly isDemo: boolean;
  getTeams(): Promise<Team[]>;
  getTeam(id: string): Promise<Team | undefined>;
  getUpcomingMatches(): Promise<Match[]>;
  getMatch(id: string): Promise<Match | undefined>;
}

class DemoStatsService implements StatsService {
  readonly isDemo = true;
  async getTeams() { return DEMO_TEAMS; }
  async getTeam(id: string) { return DEMO_TEAMS.find((t) => t.id === id); }
  async getUpcomingMatches() { return DEMO_MATCHES; }
  async getMatch(id: string) { return DEMO_MATCHES.find((m) => m.id === id); }
}

// Point de branchement unique : remplacer cette ligne le jour de la vraie API.
export const statsService: StatsService = new DemoStatsService();
