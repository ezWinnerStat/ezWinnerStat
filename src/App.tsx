// Coquille de l'app : navigation (onglets bas mobile, barre latérale ordinateur),
// routage par hash (compatible GitHub Pages), favoris et réglages persistés.
import { useCallback, useEffect, useState } from 'react';
import type { DataMeta, Match, Team } from './types';
import { loadDataset } from './services/statsService';
import Home from './screens/Home';
import AccueilScreen from './screens/AccueilScreen';
import MatchScreen from './screens/MatchScreen';
import TeamScreen from './screens/TeamScreen';
import Favorites from './screens/Favorites';
import Settings, { type TextSize, type Theme } from './screens/Settings';
import Infos from './screens/Infos';
import Comparator from './screens/Comparator';
import IosShell from './components/IosShell';
import { IconBall, IconDownload, IconInfo, IconSettings, IconStar, IconWifiOff } from './components/icons';

function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch { return initial; }
  });
  const set = useCallback((v: T) => {
    setValue(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* stockage plein : on garde l'état en mémoire */ }
  }, [key]);
  return [value, set] as const;
}

const TABS = [
  { hash: '#/', label: 'Matchs', icon: <IconBall /> },
  { hash: '#/favoris', label: 'Favoris', icon: <IconStar /> },
  { hash: '#/infos', label: 'Infos', icon: <IconInfo /> },
  { hash: '#/reglages', label: 'Réglages', icon: <IconSettings /> },
];

// Invite d'installation PWA : le bouton n'apparaît que si le navigateur la propose.
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setPromptEvent(e as InstallPromptEvent); };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  const install = useCallback(async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  }, [promptEvent]);
  return { canInstall: !!promptEvent, install };
}

export default function App() {
  const { canInstall, install } = useInstallPrompt();
  const [route, setRoute] = useState(() => window.location.hash || '#/');
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [meta, setMeta] = useState<DataMeta | null>(null);
  const [loadState, setLoadState] = useState<'chargement' | 'pret' | 'erreur'>('chargement');
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [favorites, setFavorites] = useLocalStorage<string[]>('ezwinnerstat:favoris', []);
  const [theme, setTheme] = useLocalStorage<Theme>('ezwinnerstat:theme', 'sombre');
  const [textSize, setTextSize] = useLocalStorage<TextSize>('ezwinnerstat:texte', 'normal');

  useEffect(() => {
    const onHash = () => { setRoute(window.location.hash || '#/'); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadState('chargement');
    loadDataset()
      .then((dataset) => {
        if (cancelled) return;
        setMeta(dataset.meta);
        setTeams(dataset.teams);
        // On retire des listes les matchs dont le coup d'envoi est passé.
        setMatches(dataset.matches.filter((m) => !m.kickoff || Date.parse(m.kickoff) > Date.now()));
        setLoadState('pret');
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setLoadError(e.message);
        setLoadState('erreur');
      });
    return () => { cancelled = true; };
  }, [reloadTick]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'clair');
    document.documentElement.style.fontSize = textSize === 'petit' ? '15px' : textSize === 'grand' ? '18px' : '16px';
  }, [theme, textSize]);

  const go = useCallback((hash: string) => { window.location.hash = hash; }, []);
  const toggleFavorite = useCallback((id: string) => {
    setFavorites(favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id]);
  }, [favorites, setFavorites]);

  const matchId = route.match(/^#\/match\/(.+)$/)?.[1];
  const teamId = route.match(/^#\/equipe\/(.+)$/)?.[1];
  const match = matches.find((m) => m.id === matchId);
  const team = teams.find((t) => t.id === teamId);
  const activeTab = route.startsWith('#/favoris') ? '#/favoris' : route.startsWith('#/infos') ? '#/infos' : route.startsWith('#/reglages') ? '#/reglages' : '#/';

  let screen;
  if (matchId && match) {
    const home = teams.find((t) => t.id === match.homeId)!;
    const away = teams.find((t) => t.id === match.awayId)!;
    screen = <MatchScreen meta={meta!} match={match} home={home} away={away} favorites={favorites} toggleFavorite={toggleFavorite} go={go} />;
  } else if (teamId && team) {
    screen = <TeamScreen meta={meta!} team={team} favorites={favorites} toggleFavorite={toggleFavorite} go={go} />;
  } else if (route.startsWith('#/comparateur')) {
    screen = <Comparator meta={meta!} teams={teams} go={go} />;
  } else if (route.startsWith('#/favoris')) {
    screen = <Favorites teams={teams} matches={matches} favorites={favorites} toggleFavorite={toggleFavorite} go={go} />;
  } else if (route.startsWith('#/infos')) {
    screen = <Infos meta={meta!} go={go} />;
  } else if (route.startsWith('#/reglages')) {
    screen = <Settings theme={theme} setTheme={setTheme} textSize={textSize} setTextSize={setTextSize} meta={meta!} />;
  } else {
    screen = <Home meta={meta!} teams={teams} matches={matches} favorites={favorites} toggleFavorite={toggleFavorite} go={go} />;
  }

  const navButton = (tab: (typeof TABS)[number], vertical: boolean) => (
    <button key={tab.hash} type="button" onClick={() => go(tab.hash)} aria-current={activeTab === tab.hash ? 'page' : undefined}
      className={`tap relative z-10 flex items-center gap-2 rounded-2xl px-4 py-2.5 font-bold ${vertical ? 'w-full' : 'flex-1 flex-col gap-0.5 py-2 text-xs'}`}
      style={activeTab === tab.hash
        ? { background: vertical ? 'var(--accent-soft)' : 'transparent', color: 'var(--accent)' }
        : { color: 'var(--muted)' }}>
      <span aria-hidden className="flex h-6 items-center">{tab.icon}</span>{tab.label}
    </button>
  );

  const shellIndex = activeTab === '#/favoris' ? 1 : activeTab === '#/infos' ? 2 : 0;
  const inShell = !matchId && !teamId && !route.startsWith('#/reglages') && !route.startsWith('#/comparateur');
  const shellHashes = ['#/', '#/favoris', '#/infos'];

  const offlineBanner = !online && meta ? (
    <div className="glass mb-4 flex gap-3 p-4" role="status">
      <IconWifiOff size={22} className="mt-0.5 shrink-0" />
      <p className="text-sm leading-relaxed">
        <strong>Hors ligne.</strong>{' '}
        <span style={{ color: 'var(--muted)' }}>
          Dernières données enregistrées, source {meta.source}, mises à jour le{' '}
          {new Date(meta.updatedAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.
          Elles se rafraîchiront au retour de la connexion.
        </span>
      </p>
    </div>
  ) : null;

  if (loadState !== 'pret' || !meta) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-4 text-center">
        <p className="text-2xl font-extrabold tracking-tight">ezWinnerStat</p>
        {loadState === 'chargement' ? (
          <div className="mt-6 w-full max-w-[390px] space-y-3" role="status" aria-label="Chargement des matchs">
            <div className="skeleton h-11" /><div className="skeleton h-44" /><div className="skeleton h-24" />
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Chargement des matchs…</p>
          </div>
        ) : (
          <>
            <p className="mt-3 font-bold">Données indisponibles</p>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--muted)' }} role="alert">{loadError}</p>
            <button type="button" onClick={() => setReloadTick((n) => n + 1)}
              className="glass tap mt-4 flex min-h-[44px] items-center justify-center px-5 py-3 font-bold">
              Réessayer
            </button>
          </>
        )}
      </main>
    );
  }

  return (
    <>
    {inShell && (
      <div className="md:hidden">
        <IosShell
          activeIndex={shellIndex}
          onPageChange={(i) => { if (shellHashes[i] !== activeTab) go(shellHashes[i]); }}
          pages={[
            { id: 'matchs', title: 'Matchs', icon: <IconBall />, content: <>
              {canInstall && (
                <button type="button" onClick={install}
                  className="glass tap mb-4 flex min-h-[44px] w-full items-center justify-center gap-2 px-4 py-3 font-bold">
                  <IconDownload size={20} /> Installer ezWinnerStat
                </button>
              )}
              {offlineBanner}
              <AccueilScreen meta={meta!} teams={teams} matches={matches} favorites={favorites} go={go} />
            </> },
            { id: 'favoris', title: 'Favoris', icon: <IconStar />, content:
              <Favorites teams={teams} matches={matches} favorites={favorites} toggleFavorite={toggleFavorite} go={go} /> },
            { id: 'infos', title: 'Infos', icon: <IconInfo />, content: <Infos meta={meta!} go={go} /> },
          ]}
        />
      </div>
    )}
    <div className={`mx-auto flex min-h-dvh w-full max-w-6xl ${inShell ? 'hidden md:flex' : ''}`}>
      {/* Ordinateur : barre latérale */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 p-4 md:flex">
        <p className="mb-4 px-2 text-xl font-extrabold">ezWinner<span style={{ color: 'var(--accent)' }}>Stat</span></p>
        {TABS.map((t) => navButton(t, true))}
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-6 md:pb-10">
        {canInstall && (
          <button type="button" onClick={install}
            className="glass tap mb-4 flex w-full items-center justify-center gap-2 px-4 py-3 font-bold"
            style={{ color: 'var(--accent)' }}>
            <IconDownload size={20} /> Installer ezWinnerStat
          </button>
        )}
        {offlineBanner}
        {screen}
      </main>

      {/* Mobile : barre d'onglets en bas, effet verre */}
      <nav className="liquid-floating fixed inset-x-5 bottom-[calc(env(safe-area-inset-bottom)+0.85rem)] z-10 flex gap-1 rounded-full p-1.5 md:hidden" aria-label="Navigation principale">
        <span aria-hidden className="onglet-indicateur pointer-events-none absolute bottom-1.5 left-1.5 top-1.5 rounded-full border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
          style={{
            width: 'calc((100% - 0.75rem - 0.75rem) / 4)',
            transform: `translateX(calc(${Math.max(0, TABS.findIndex((t) => t.hash === activeTab)) * 100}% + ${Math.max(0, TABS.findIndex((t) => t.hash === activeTab)) * 0.25}rem))`,
            background: 'var(--accent-soft)',
          }} />
        {TABS.map((t) => navButton(t, false))}
      </nav>
    </div>
    </>
  );
}
