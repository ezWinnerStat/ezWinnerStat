// Structure style iPhone « Liquid Glass » : fond noir pur, texte blanc,
// verre translucide, pages balayées horizontalement (scroll-snap natif),
// barre d'onglets synchronisée avec le balayage et avec la route #/.
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface Page {
  id: string;
  title: string;
  icon: string;
  content: ReactNode;
}

const glass =
  'border border-white/15 bg-white/[0.08] backdrop-blur-2xl backdrop-saturate-150 ' +
  'shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]';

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
  const settling = useRef(false);
  const scrollTimer = useRef<number | undefined>(undefined);

  const goTo = (i: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    settling.current = true;
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth && !calm ? 'smooth' : 'auto' });
    window.setTimeout(() => { settling.current = false; }, calm || !smooth ? 50 : 450);
  };

  // Route -> balayage : un lien #/favoris ouvre directement la bonne page.
  useEffect(() => {
    setActive(activeIndex);
    goTo(activeIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.min(pages.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    if (i !== active) setActive(i);
    // Route mise à jour seulement quand le balayage se pose sur une page.
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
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
            className="h-full w-full shrink-0 snap-start snap-always overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pt-[calc(env(safe-area-inset-top)+1.25rem)]"
          >
            <h1 className="mb-4 text-[34px] font-bold tracking-tight">{p.title}</h1>
            {p.content}
          </section>
        ))}
      </div>

      <nav
        aria-label="Navigation principale"
        className={`${glass} absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] flex rounded-full p-1.5`}
      >
        {pages.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => { setActive(i); goTo(i); onPageChange(i); }}
            aria-current={i === active ? 'page' : undefined}
            className={`flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center rounded-full text-[11px] font-semibold transition-colors motion-reduce:transition-none ${
              i === active ? 'bg-white/20 text-white' : 'text-white/55'
            }`}
          >
            <span aria-hidden className="text-lg">{p.icon}</span>
            {p.title}
          </button>
        ))}
      </nav>
    </div>
  );
}

export function GlassCard({ children }: { children: ReactNode }) {
  return <div className={`${glass} mb-3 rounded-3xl p-4`}>{children}</div>;
}
