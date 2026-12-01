import raw from './theme.json';

export type ColorName = keyof typeof raw.light;
export type Scheme = 'light' | 'dark';

/** Colours used by the designs that are not in docs/theme.json but follow its rules. */
const extraLight = {
  onHero: '#FFFFFF',
  onHeroMuted: 'rgba(255,255,255,0.82)',
  heroOverlay: 'rgba(255,255,255,0.14)',
  heroOverlaySoft: 'rgba(255,255,255,0.12)',
  heroRing: 'rgba(255,255,255,0.12)',
  heroTrack: 'rgba(255,255,255,0.18)',
  podiumSilver: '#C9C6DD',
  podiumBronze: '#E0A97A',
  sheetShadow: 'rgba(0,0,0,0.14)',
  onSuccess: '#FFFFFF',
};
const extraDark: typeof extraLight = { ...extraLight, onSuccess: '#0F0D1E' };

export type Palette = typeof raw.light & typeof extraLight;

export const palettes: Record<Scheme, Palette> = {
  light: { ...raw.light, ...extraLight },
  dark: { ...raw.dark, ...extraDark },
};

export const fonts = {
  display: raw.fonts.display,
  text: raw.fonts.text,
  weights: raw.fonts.weights,
} as const;

export const radius = raw.radius;
export const spacing = raw.spacing;
export const sizes = raw.sizes;
export const themeRules = raw.rules;

/** CSS custom properties for a palette, e.g. `--page: #F7F6FA`. */
export function cssVars(scheme: Scheme): string {
  return Object.entries(palettes[scheme])
    .map(([k, v]) => `--${k}:${v};`)
    .join('');
}
export * from './flame';
