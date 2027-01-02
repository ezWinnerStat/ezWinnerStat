// Écran Infos : honnêteté données, méthode, accès réglages.
import { DataBadge } from '../components/ui';
import type { DataMeta } from '../types';
import { STAT_DEFS } from '../data/statDefs';
import { IconCompass, IconSettings } from '../components/icons';

export default function Infos({ meta, go }: { meta: DataMeta; go: (hash: string) => void }) {
  return (
    <div className="screen-in">
      <DataBadge meta={meta} />
      <div className="glass mt-3 p-4">
        <p className="font-bold">Données réelles, moyennes des 5 derniers matchs</p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          Source : {meta.source}. Chaque moyenne repose sur les derniers matchs joués de
          l’équipe, 5 au maximum, le nombre réel est indiqué sur sa page. Aucune stat
          n’est inventée : quand une donnée manque, l’app affiche « Non disponible ».
          Les entrées dans la surface approchent les touches, et la possession est la
          part des livraisons tentées (pass_share).
        </p>
      </div>
      <div className="glass mt-3 p-4">
        <p className="flex items-center gap-2 font-bold"><IconCompass size={20} /> Indications, jamais de promesse</p>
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
        <span className="inline-flex items-center gap-2"><IconSettings size={20} /> Réglages</span>
      </button>
    </div>
  );
}
