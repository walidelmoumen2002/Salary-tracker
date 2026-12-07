import React from 'react';

type P = React.SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 18, sw = 1.8) => ({
  xmlns: 'http://www.w3.org/2000/svg',
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: sw,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

const make = (paths: React.ReactNode, sw?: number) =>
  ({ size, ...p }: P) => <svg {...base(size, sw)} {...p}>{paths}</svg>;

export const PlusIcon     = make(<path d="M12 5v14M5 12h14" />, 2.2);
export const XIcon        = make(<path d="M18 6 6 18M6 6l12 12" />, 2);
export const CheckIcon    = make(<path d="M20 6 9 17l-5-5" />, 2.2);
export const TrashIcon    = make(<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" />);
export const MenuIcon     = make(<path d="M4 7h16M4 12h16M4 17h10" />);
export const SunIcon      = make(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const MoonIcon     = make(<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />);
export const LogoutIcon   = make(<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />);
export const HomeIcon     = make(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></>);
export const ListIcon     = make(<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />, 2);
export const HistoryIcon  = make(<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3.5 2" /></>);
export const RepeatIcon   = make(<><path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></>);
export const PieIcon      = make(<><path d="M12 3v9l7.5 4.3A9 9 0 1 0 12 3z" /><path d="M12 3a9 9 0 0 1 7.5 13.3" /></>);
export const CardIcon     = make(<><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20" /></>);
export const PiggyIcon    = make(<><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z" /><path d="M16 11h.01" /></>);
export const BarsIcon     = make(<path d="M6 20V10M12 20V4M18 20v-6" />, 2);
export const WalletIcon   = make(<><path d="M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6" /><path d="M16 12h.01" /></>);
export const PencilIcon   = make(<><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></>);
export const SettingsIcon = make(<><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>);
export const UndoIcon     = make(<><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>);
export const CalendarIcon = make(<><rect x="3" y="4" width="18" height="17" rx="2.5" /><path d="M16 2v4M8 2v4M3 9h18" /></>);

/* ── Category glyphs ─────────────────────────────────────────────────────── */
const CAT_GLYPHS: Record<string, React.ReactNode> = {
  food:          <><path d="M7 2v8a2 2 0 0 0 4 0V2M9 2v20" /><path d="M17 2c-1.7 0-3 2.2-3 5s1.3 4 3 4v11" /></>,
  transport:     <><path d="M5 17h14M6 17l1.5-8.5A2 2 0 0 1 9.5 7h5a2 2 0 0 1 2 1.5L18 17" /><circle cx="8" cy="18.5" r="1.5" /><circle cx="16" cy="18.5" r="1.5" /></>,
  utilities:     <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
  housing:       <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>,
  entertainment: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m10 9 5 3-5 3z" /></>,
  health:        <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6a5 5 0 1 1 7.5 6.6z" />,
  shopping:      <><path d="M6 7h12l-1 13H7L6 7z" /><path d="M9 7a3 3 0 0 1 6 0" /></>,
  education:     <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></>,
  other:         <><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></>,
};

export function CategoryGlyph({ category, size = 18 }: { category: string; size?: number }) {
  const g = CAT_GLYPHS[category.toLowerCase()];
  if (g) return <svg {...base(size, 1.8)}>{g}</svg>;
  return (
    <span className="display font-semibold leading-none" style={{ fontSize: size * 0.72 }}>
      {category.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
