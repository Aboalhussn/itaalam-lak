/**
 * Streak flame tiers transcribed 1:1 from assets/brand/flame/flame-t*.svg (viewBox 0 0 100 100).
 * test/flame.test.ts parses those files and checks every path, fill and transform matches.
 */
export const FLAME_PATHS = {
  outer: 'M50 4C60 22 82 36 80 62A30 30 0 0 1 20 62C19 48 28 38 36 32C37 42 41 47 46 49C42 34 44 18 50 4Z',
  mid: 'M50 30C56 42 68 48 68 64A18 18 0 0 1 32 64C32 56 36 50 41 46C42 52 44 55 47 56C45 46 46 38 50 30Z',
  core: 'M50 54c3 6 9 9 9 16a9 9 0 0 1-18 0c0-6 5-9 9-16z',
  crown: 'M38 3l6 5 6-7 6 7 6-5-2.5 11h-19z',
} as const;

export const FLAME_SPARKS = [
  { cx: 18, cy: 30, r: 3.5 },
  { cx: 84, cy: 22, r: 3 },
  { cx: 88, cy: 48, r: 2.5 },
  { cx: 12, cy: 56, r: 2.5 },
] as const;

export interface FlameTierArt {
  /** `translate(x y) scale(s)` of the #flame group. */
  tx: number;
  ty: number;
  scale: number;
  /** t0 is an outline only. */
  outline?: { stroke: string; width: number };
  outer?: string;
  mid?: string;
  core?: string;
  sparks?: string;
  glow?: { fill: string; opacity: number };
  crown?: string;
}

export const FLAME_TIERS: readonly FlameTierArt[] = [
  { tx: 15, ty: 28, scale: 0.7, outline: { stroke: '#C9C6DD', width: 6 } },
  { tx: 14, ty: 26, scale: 0.72, outer: '#FF9F2E', mid: '#F5B83D' },
  { tx: 8, ty: 14, scale: 0.84, outer: '#FF7A1A', mid: '#F5B83D', core: '#FFF1C2' },
  { tx: 3, ty: 4, scale: 0.94, outer: '#F25C12', mid: '#FF9F2E', core: '#FFF1C2', sparks: '#F5B83D' },
  { tx: 0, ty: 0, scale: 1, outer: '#E2400B', mid: '#FF8A1F', core: '#FFF7DD', sparks: '#F5B83D', glow: { fill: '#F5B83D', opacity: 0.22 } },
  { tx: 7, ty: 12, scale: 0.86, outer: '#6A5AE8', mid: '#A79BFF', core: '#FFFFFF', sparks: '#FFFFFF', glow: { fill: '#A79BFF', opacity: 0.22 }, crown: '#F5B83D' },
];

/** Glow circle (t4, t5). */
export const FLAME_GLOW = { cx: 50, cy: 62, r: 44 } as const;

/**
 * Flicker strength per tier: higher tiers flicker faster and stronger.
 * `amp` scales the base keyframes (scaleY 1 → 1.06 → 0.97, skewX ±2°); `ms` is one cycle.
 */
export const FLAME_MOTION: readonly { amp: number; ms: number }[] = [
  { amp: 0, ms: 0 },
  { amp: 0.7, ms: 2400 },
  { amp: 0.85, ms: 2000 },
  { amp: 1, ms: 1600 },
  { amp: 1.2, ms: 1250 },
  { amp: 1.35, ms: 1000 },
];
