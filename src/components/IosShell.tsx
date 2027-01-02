// Structure style iPhone « Liquid Glass » : fond noir pur, texte blanc,
// verre translucide, pages balayées horizontalement (scroll-snap natif),
// barre d'onglets synchronisée avec le balayage et avec la route #/.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export interface Page {
  id: string;
  title: string;
  icon: ReactNode;
  content: ReactNode;
}

const glass = 'liquid-floating';

interface Props {
  pages: Page[];
  /** Page active imposée par la route (#/, #/favoris, #/infos). */
  activeIndex: number;
  /** Appelé quand le balayage ou un onglet change de page. */
  onPageChange: (index: number) => void;
}

export default function IosShell({ pages, activeIndex, onPageChange }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(activeIndex);
  // Position continue du balayage, en pages (0, 0.5, 1…) : l'indicateur suit le doigt.
  const [progress, setProgress] = useState(activeIndex);
  const [swiping, setSwiping] = useState(false);
  const settling = useRef(false);
  const scrollTimer = useRef<number | undefined>(undefined);

  const goTo = (i: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    settling.current = true;
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth && !calm ? 'smooth' : 'auto' });
    window.setTimeout(() => { settling.current = false; }, calm || !smooth ? 50 : 300);
  };

  // Route -> balayage : un lien #/favoris ouvre directement la bonne page.
  useEffect(() => {
    setActive(activeIndex);
    setProgress(activeIndex);
    goTo(activeIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const raw = el.scrollLeft / el.clientWidth;
    setProgress(Math.min(pages.length - 1, Math.max(0, raw)));
    setSwiping(true);
    const i = Math.min(pages.length - 1, Math.max(0, Math.round(raw)));
    if (i !== active) setActive(i);
    // Route mise à jour seulement quand le balayage se pose sur une page.
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      setSwiping(false);
      if (!settling.current) onPageChange(i);
    }, 160);
  };

  return (
    <div className="relative mx-auto h-[100dvh] max-w-[430px] overflow-hidden bg-black text-white [font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif]">
      <div
        ref={track}
        onScroll={onScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pages.map((p) => (
          <section
            key={p.id}
            aria-label={p.title}
            className="h-full w-full shrink-0 snap-start snap-always overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+7.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)]"
          >
            <h1 className="mb-3 text-[34px] font-bold leading-none tracking-[-0.035em]">{p.title}</h1>
            {p.content}
          </section>
        ))}
      </div>

      {/* Scroll edge : le contenu se dissout sous la pilule flottante. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
      <nav
        aria-label="Navigation principale"
        className={`${glass} absolute inset-x-5 bottom-[calc(env(safe-area-inset-bottom)+0.85rem)] z-20 flex rounded-full p-1.5`}
      >
        <span aria-hidden
          className={`onglet-indicateur ${swiping ? 'onglet-indicateur--balayage' : ''} pointer-events-none absolute bottom-1.5 left-1.5 top-1.5 rounded-full border border-white/25 bg-white/[0.22] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_18px_rgba(0,0,0,0.35)]`}
          style={{
            width: `calc((100% - 0.75rem) / ${pages.length})`,
            transform: `translateX(${progress * 100}%)`,
          }} />
        {pages.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => { setActive(i); goTo(i); onPageChange(i); }}
            aria-current={i === active ? 'page' : undefined}
            className={`presse relative z-10 flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center rounded-full text-[11px] font-semibold ${
              i === active ? 'text-white' : 'text-white/55'
            }`}
          >
            <span aria-hidden className="flex h-6 items-center">{p.icon}</span>
            {p.title}
          </button>
        ))}
      </nav>
    </div>
  );
}

export function GlassCard({ children, index = 0 }: { children: ReactNode; index?: number }) {
  return (
    <div className={`${glass} carte-entree courbe mb-3 rounded-3xl p-4`}
      style={{ '--entree-index': Math.min(index, 5) } as CSSProperties}>
      {children}
    </div>
  );
}
