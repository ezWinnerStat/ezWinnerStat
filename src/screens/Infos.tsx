// Écran Infos : honnêteté données, méthode, accès réglages.
import { DemoBadge } from '../components/ui';
import { STAT_DEFS } from '../data/statDefs';

export default function Infos({ go }: { go: (hash: string) => void }) {
  return (
    <div className="screen-in">
      <DemoBadge />
      <div className="glass mt-3 p-4">
        <p className="font-bold">⚠️ Données de démonstration</p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          Les équipes, matchs et statistiques affichés sont fictifs, en attendant le branchement
          d’une vraie source. Aucune stat n’est inventée comme si elle était réelle :
          quand une donnée manque, l’app affiche « Non disponible ».
        </p>
      </div>
      <div className="glass mt-3 p-4">
        <p className="font-bold">🧭 Indications, jamais de promesse</p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          L’avantage statistique pondéré décrit des tendances récentes. Il ne promet aucun
          vainqueur : un match se joue aussi sur le contexte, les blessures et le jour même.
        </p>
      </div>
      <h2 className="mb-3 mt-6 text-lg font-bold">Les 10 stats, par priorité</h2>
      <div className="glass divide-y p-2" style={{ borderColor: 'var(--border)' }}>
        {[...new Set(STAT_DEFS.map((d) => d.rank))].map((rank) => {
          const def = STAT_DEFS.find((d) => d.rank === rank)!;
          return (
            <p key={rank} className="px-2 py-2.5 text-sm">
              <strong>{rank}. {def.label.replace(/ (créés|concédés|subis)$/, '')}</strong>
              <span style={{ color: 'var(--muted)' }}> — {def.hint}</span>
            </p>
          );
        })}
      </div>
      <button type="button" onClick={() => go('#/reglages')}
        className="glass tap mt-4 flex min-h-[44px] w-full items-center justify-center px-4 py-3 font-bold">
        ⚙️ Réglages
      </button>
    </div>
  );
}
