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
  // Stages path: one colour per CEFR level (button face + its darker 3D lip), locked buttons and chests.
  unitA1: '#3FA34D', unitA1Lip: '#2B7A37',
  unitA2: '#159A9C', unitA2Lip: '#0E7173',
  unitB1: '#3A6FE0', unitB1Lip: '#2850AA',
  unitB2: '#7B4FE0', unitB2Lip: '#5935AC',
  unitC1: '#E07A2E', unitC1Lip: '#A9571E',
  unitC2: '#D3405F', unitC2Lip: '#9E2B45',
  onUnit: '#FFFFFF',
  nodeLocked: '#E4E2EE', nodeLockedLip: '#CBC8DA', nodeLockedIcon: '#A19DB8',
  chest: '#F5B83D', chestLip: '#B9821C', chestDark: '#7A5200',
  chestWood: '#B8692F', chestWoodLip: '#7F431D', chestGlow: 'rgba(245,184,61,0.35)',
  leaf: '#46A857', leafLip: '#2E7A3C', trunk: '#9A6235', trunkLip: '#6E4322', cloud: '#FFFFFF', cloudLip: '#DCD9EA', pageWhite: '#FFFDF7',
  pathDeco: 'rgba(11,5,88,0.08)',
};
const extraDark: typeof extraLight = {
  ...extraLight,
  onSuccess: '#0F0D1E',
  unitA1: '#4CB85B', unitA1Lip: '#2E7D3A',
  unitA2: '#22B0B2', unitA2Lip: '#137577',
  unitB1: '#5583F0', unitB1Lip: '#2F56B0',
  unitB2: '#8D66F0', unitB2Lip: '#5B3AB0',
  unitC1: '#EE8E45', unitC1Lip: '#A85A22',
  unitC2: '#E65A78', unitC2Lip: '#A0304A',
  nodeLocked: '#2C2850', nodeLockedLip: '#1C1838', nodeLockedIcon: '#5E5982',
  chestLip: '#9A6A12',
  chestWood: '#A75E2A', chestWoodLip: '#6A3818', chestGlow: 'rgba(245,184,61,0.25)',
  leaf: '#4FB862', leafLip: '#2C6E39', trunk: '#8A5730', trunkLip: '#5C381C', cloud: '#D9D6EE', cloudLip: '#A7A2C8', pageWhite: '#EDEAF7',
  pathDeco: 'rgba(255,255,255,0.06)',
};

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
export * from './pathArt';
