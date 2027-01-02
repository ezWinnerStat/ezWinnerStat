// Icônes vectorielles ezWinnerStat : un seul trait, une seule grille 24 px.
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 22, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    ...props,
  };
}

export const IconBall = (p: IconProps) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="m12 7 3.2 2.3-1.2 3.7h-4L8.8 9.3 12 7Z" /><path d="M12 3v4M20.5 9.5 15.2 9.3M17.5 19l-3.5-6M6.5 19 10 13M3.5 9.5l5.3-.2" /></svg>
);
export const IconStar = ({ filled = false, ...p }: IconProps & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? 'currentColor' : 'none'}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" /></svg>
);
export const IconInfo = (p: IconProps) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><circle cx="12" cy="8" r=".6" fill="currentColor" /></svg>
);
export const IconSettings = (p: IconProps) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></svg>
);
export const IconSearch = (p: IconProps) => (
  <svg {...base(p)}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
);
export const IconClose = (p: IconProps) => (
  <svg {...base(p)}><path d="m6 6 12 12M18 6 6 18" /></svg>
);
export const IconChevronDown = (p: IconProps) => (
  <svg {...base(p)}><path d="m6 9 6 6 6-6" /></svg>
);
export const IconArrowLeft = (p: IconProps) => (
  <svg {...base(p)}><path d="M20 12H5M11 6l-6 6 6 6" /></svg>
);
export const IconArrowRight = (p: IconProps) => (
  <svg {...base(p)}><path d="M4 12h15M13 6l6 6-6 6" /></svg>
);
export const IconCompass = (p: IconProps) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>
);
export const IconDownload = (p: IconProps) => (
  <svg {...base(p)}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
);
export const IconHome = (p: IconProps) => (
  <svg {...base(p)}><path d="m4 11 8-7 8 7M6.5 9.5V20h11V9.5" /></svg>
);
export const IconPlane = (p: IconProps) => (
  <svg {...base(p)}><path d="M3 11.5 21 4l-5.5 16-3.7-6.3L3 11.5Z" /><path d="m11.8 13.7 3.7-4.2" /></svg>
);
export const IconStadium = (p: IconProps) => (
  <svg {...base(p)}><path d="M4 18V9.5C4 7 7.6 5 12 5s8 2 8 4.5V18" /><path d="M4 18h16M8 18v-5h8v5M4 13.5c2.4 1.2 5.1 1.8 8 1.8s5.6-.6 8-1.8" /></svg>
);
export const IconBattery = (p: IconProps) => (
  <svg {...base(p)}><rect x="3" y="8" width="16" height="8" rx="2.5" /><path d="M21.5 11v2M6.5 11v2M10 11v2" /></svg>
);
export const IconHealth = (p: IconProps) => (
  <svg {...base(p)}><path d="M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.7-7 10-7 10Z" /><path d="M12 8v6M9 11h6" /></svg>
);
export const IconCard = (p: IconProps) => (
  <svg {...base(p)}><rect x="7" y="3.5" width="10" height="17" rx="2" /></svg>
);
export const IconChart = (p: IconProps) => (
  <svg {...base(p)}><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg>
);
export const IconCompare = (p: IconProps) => (
  <svg {...base(p)}><path d="M8 4v16M16 4v16M4 8h4M16 16h4M4 16h4M16 8h4" /></svg>
);
export const IconShare = (p: IconProps) => (
  <svg {...base(p)}><path d="M12 15V4M8 7l4-4 4 4" /><path d="M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7" /></svg>
);
export const IconAlert = (p: IconProps) => (
  <svg {...base(p)}><path d="M12 4 21 20H3L12 4Z" /><path d="M12 10v5" /><circle cx="12" cy="17.4" r=".6" fill="currentColor" /></svg>
);
export const IconBook = (p: IconProps) => (
  <svg {...base(p)}><path d="M5 4h13a1 1 0 0 1 1 1v15H6a2 2 0 0 1-2-2V4Z" /><path d="M4 18a2 2 0 0 1 2-2h13" /></svg>
);
export const IconWifiOff = (p: IconProps) => (
  <svg {...base(p)}><path d="m4 4 16 16" /><path d="M8.5 16.5a5 5 0 0 1 7 0M5.5 13a10 10 0 0 1 3.2-2.2M12 20h.01M15.5 10.8A10 10 0 0 1 18.5 13" /></svg>
);
