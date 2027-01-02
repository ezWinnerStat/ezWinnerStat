// Comparateur libre : deux équipes au choix, mêmes 10 stats, aucune promesse.
import { useMemo, useState } from 'react';
import type { DataMeta, Team } from '../types';
import { STAT_DEFS } from '../data/statDefs';
import { DataAlert, DataBadge, TeamBadge, fmt } from '../components/ui';
import { IconArrowLeft, IconChevronDown, IconCompare } from '../components/icons';

interface Props { meta: DataMeta; teams: Team[]; go: (hash: string) => void; }

export default function Comparator({ meta, teams, go }: Props) {
  const sorted = useMemo(() => [...teams].sort((a, b) => a.name.localeCompare(b.name, 'fr')), [teams]);
  const [aId, setAId] = useState(sorted[0]?.id ?? '');
  const [bId, setBId] = useState(sorted[1]?.id ?? '');
  const a = teams.find((t) => t.id === aId);
  const b = teams.find((t) => t.id === bId);
  const select = (value: string, set: (v: string) => void, label: string) => (
    <label className="glass flex min-h-[52px] items-center gap-2 px-3 py-2">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} aria-label={label}
        className="min-h-[44px] w-full appearance-none bg-transparent text-base font-bold outline-none [&>option]:bg-black [&>option]:text-white">
        {sorted.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.league}</option>)}
      </select>
      <IconChevronDown size={20} className="shrink-0" />
    </label>
  );
  return (
    <div className="screen-in">
      <button type="button" onClick={() => go('#/')} className="tap mb-3 flex min-h-[44px] items-center gap-2 font-bold"><IconArrowLeft size={20} /> Matchs</button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"><IconCompare /> Comparateur</h1>
        <DataBadge meta={meta} />
      </div>
      <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Choisis deux équipes. Moyennes récentes, tendances seulement, aucune promesse de vainqueur.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {select(aId, setAId, 'Première équipe')}
        {select(bId, setBId, 'Deuxième équipe')}
      </div>
      {a && b && <DataAlert meta={meta} teams={[a, b]} />}
      {a && b && a.id === b.id && (
        <p className="glass mt-3 p-4 text-center text-sm" style={{ color: 'var(--muted)' }}>Choisis deux équipes différentes pour comparer.</p>
      )}
      {a && b && a.id !== b.id && (
        <>
          <div className="glass mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-4 text-center">
            {[a, b].map((t, i) => (
              <div key={t.id} className={`flex flex-col items-center gap-2 ${i === 1 ? 'order-3' : ''}`}>
                <TeamBadge team={t} size={48} />
                <button type="button" onClick={() => go(`#/equipe/${t.id}`)} className="tap min-h-[44px] text-[17px] font-bold leading-tight">{t.name}</button>
                <span className="text-xs" style={{ color: 'var(--muted)' }}>{t.sampleMatches ?? t.form.length} match{(t.sampleMatches ?? t.form.length) > 1 ? 's' : ''} de moyenne</span>
              </div>
            ))}
            <span className="order-2 text-sm font-extrabold tracking-[0.16em]" style={{ color: 'var(--faint)' }}>VS</span>
          </div>
          <div className="glass mt-3 divide-y p-2" style={{ borderColor: 'var(--border)' }}>
            {STAT_DEFS.map((def) => {
              const x = a.stats[def.key], y = b.stats[def.key];
              const better = x === null || y === null || x === y ? -1 : (def.lowerBetter ? x < y : x > y) ? 0 : 1;
              return (
                <div key={def.key} className="flex items-baseline justify-between gap-2 px-2 py-3">
                  <span className="num w-[76px] shrink-0 text-[17px] font-extrabold" style={{ color: better === 0 ? 'var(--accent)' : undefined }}>{fmt(x, def.digits, def.suffix)}</span>
                  <span className="min-w-0 flex-1 text-center">
                    <span className="block font-semibold leading-tight">{def.label}</span>
                    <span className="block text-xs" style={{ color: 'var(--muted)' }}>Priorité {def.rank} · {def.hint}</span>
                  </span>
                  <span className="num w-[76px] shrink-0 text-right text-[17px] font-extrabold" style={{ color: better === 1 ? 'var(--accent)' : undefined }}>{fmt(y, def.digits, def.suffix)}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
