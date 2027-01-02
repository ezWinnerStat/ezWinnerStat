// Écran Infos : honnêteté données, méthode, accès réglages.
import { DataBadge } from '../components/ui';
import type { DataMeta } from '../types';
import { STAT_DEFS } from '../data/statDefs';
import { IconBook, IconCompass, IconSettings } from '../components/icons';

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
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          Le score sur 100 est proportionnel : chaque stat partage ses points selon
          l’écart réel entre les deux équipes, pondéré par priorité, total égal à 100.
          Un petit écart donne un score proche de 50-50, et le score reste toujours
          entre 20 et 80, jamais un 100-0 trompeur. La note de risque vient de
          l’écart entre les deux scores : 20 points ou plus (60-40) = Modéré 6/10,
          de 10 à moins de 20 (55-45) = Élevé 8/10, moins de 10 = Très élevé 9/10,
          10 étant le plus risqué. Moins de 5 matchs, plus de 3 stats sur 10
          manquantes ou des données de plus de 24 h : le match est « Non noté », avec la
          raison. Indication statistique, pas une prédiction. Parier comporte un risque
          de perte.
        </p>
      </div>
      <h2 className="mb-3 mt-6 flex items-center gap-2 text-lg font-bold"><IconBook size={21} /> Glossaire des stats</h2>
      <p className="mb-3 text-sm" style={{ color: 'var(--muted)' }}>Chaque stat expliquée simplement, dans l’ordre de priorité. « Non disponible » veut dire que la source ne fournit pas la donnée : rien n’est inventé.</p>
      <div className="glass divide-y p-2" style={{ borderColor: 'var(--border)' }}>
        {STAT_DEFS.map((def) => (
          <article key={def.key} className="px-2 py-3">
            <h3 className="font-bold">{def.rank}. {def.label}</h3>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{def.glossary}</p>
          </article>
        ))}
      </div>
      <button type="button" onClick={() => go('#/reglages')}
        className="glass tap mt-4 flex min-h-[44px] w-full items-center justify-center px-4 py-3 font-bold">
        <span className="inline-flex items-center gap-2"><IconSettings size={20} /> Réglages</span>
      </button>
    </div>
  );
}
