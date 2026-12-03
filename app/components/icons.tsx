/** Smart Check-beeldmerk (brandbook v1.1): vlak paars vlak, witte T-balk met vinkje. Geen kleurverloop. */
export function Logo({ size = 40, mono = false }: { size?: number; mono?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 68 68" aria-hidden="true" className="logo-mark">
      <rect width="68" height="68" rx="17" className={mono ? 'logo-mark-bg mono' : 'logo-mark-bg'} />
      <path d="M17 21H51L30 49L18 37" fill="none" className="logo-mark-check" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Volledig logo: beeldmerk + woordmerk "taskovsky" met de Completion Dot. */
const WM_SIZE = { sm: 22, md: 30, lg: 40 } as const;

export function Wordmark({ size = 'md' }: { size?: keyof typeof WM_SIZE }) {
  return (
    <span className={`wordmark wordmark-${size}`}>
      <Logo size={WM_SIZE[size]} />
      <span className="wordmark-text">
        taskovsky<span className="wordmark-dot" />
      </span>
    </span>
  );
}

export function Icon({ d, size = 26 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export const FEATURE_ICONS = [
  'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
  'M4 20V14M10 20V8M16 20V11M22 20V4',
  'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8L19 15z',
];

export const NAV_ICONS = [
  'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V10z',
  'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9',
  'M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z',
  'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M22 21v-2a4 4 0 00-3-3.9',
];

export const MODULE_ICONS = [
  'M9 12l2 2 4-4M12 22a10 10 0 110-20 10 10 0 010 20z',
  'M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8zM8 10h8M8 14h5',
  'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
];

/** AI-sterretjes (sparkles) */
export const SPARKLES =
  'M9.9 15.5a2 2 0 00-1.4-1.4l-6.1-1.6a.5.5 0 010-1l6.1-1.6a2 2 0 001.4-1.4l1.6-6.1a.5.5 0 011 0l1.6 6.1a2 2 0 001.4 1.4l6.1 1.6a.5.5 0 010 1l-6.1 1.6a2 2 0 00-1.4 1.4l-1.6 6.1a.5.5 0 01-1 0zM20 3v4M22 5h-4M4 17v2M5 18H3';
