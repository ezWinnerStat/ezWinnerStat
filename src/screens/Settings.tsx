// Écran Réglages : thème, taille du texte, source de données.
import { DemoBadge } from '../components/ui';

export type Theme = 'sombre' | 'clair';
export type TextSize = 'petit' | 'normal' | 'grand';

interface Props {
  theme: Theme;
  setTheme: (t: Theme) => void;
  textSize: TextSize;
  setTextSize: (s: TextSize) => void;
  isDemo: boolean;
}

function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="glass flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="font-bold">{label}</p>
      <div className="flex rounded-full p-1" style={{ background: 'var(--track)' }} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
            className="tap rounded-full px-4 py-1.5 text-sm font-bold"
            style={value === o.value ? { background: 'var(--accent)', color: 'var(--on-accent)' } : { color: 'var(--muted)' }}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Settings({ theme, setTheme, textSize, setTextSize, isDemo }: Props) {
  return (
    <div className="screen-in">
      <h1 className="text-3xl font-extrabold tracking-tight">Réglages</h1>
      <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Gardés sur cet appareil.</p>
      <div className="mt-5 space-y-3">
        <Choice label="Thème" value={theme} onChange={setTheme}
          options={[{ value: 'sombre', label: '🌙 Sombre' }, { value: 'clair', label: '☀️ Clair' }]} />
        <Choice label="Taille du texte" value={textSize} onChange={setTextSize}
          options={[{ value: 'petit', label: 'Petit' }, { value: 'normal', label: 'Normal' }, { value: 'grand', label: 'Grand' }]} />
        <div className="glass p-4">
          <p className="font-bold">Source de données</p>
          <div className="mt-2">{isDemo ? <DemoBadge /> : <span>API connectée</span>}</div>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {isDemo
              ? 'Les chiffres affichés sont fictifs, pour valider l’interface. Une vraie API se branchera dans le service de données, sans changer les écrans. Aucune clé secrète ne sera mise dans le code du navigateur.'
              : 'Données réelles via l’API branchée dans le service de données.'}
          </p>
        </div>
        <div className="glass p-4">
          <p className="font-bold">À propos</p>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            ezWinnerStat v1 — les analyses sont des indications basées sur des tendances, jamais une promesse de vainqueur.
          </p>
        </div>
      </div>
    </div>
  );
}
