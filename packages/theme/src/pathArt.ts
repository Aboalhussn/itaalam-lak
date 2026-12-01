import type { Palette } from './index';

/**
 * Original flat illustrations for the stages path (drawn for Itaalam Lak, no third-party art).
 * Each part is an SVG path filled with a theme colour token, so light / dark follow the palette.
 */
export type ArtToken = keyof Palette;
export interface ArtPart { d: string; fill: ArtToken }
export interface Art { w: number; h: number; parts: ArtPart[] }

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const rect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.46 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};

const palm: Art = {
  w: 120,
  h: 150,
  parts: [
    { d: ellipse(62, 143, 34, 6), fill: 'pathDeco' },
    { d: 'M55 141C57 113 53 87 59 59L69 59C65 87 69 113 67 141Z', fill: 'trunk' },
    { d: 'M63 141C65 113 61 87 67 59L69 59C65 87 69 113 67 141Z', fill: 'trunkLip' },
    { d: 'M55 119L67 116L67 120L55 123Z', fill: 'trunkLip' },
    { d: 'M56 99L67 96L67 100L56 103Z', fill: 'trunkLip' },
    { d: 'M57 79L68 76L68 80L57 83Z', fill: 'trunkLip' },
    { d: 'M64 58C55 34 37 22 15 24C33 32 48 44 62 62Z', fill: 'leafLip' },
    { d: 'M64 58C73 34 91 22 113 24C95 32 80 44 66 62Z', fill: 'leafLip' },
    { d: 'M64 58C49 40 23 40 5 60C24 52 44 54 64 65Z', fill: 'leaf' },
    { d: 'M64 58C79 40 105 40 119 60C100 52 82 54 64 65Z', fill: 'leaf' },
    { d: 'M64 58C59 36 63 17 71 6C73 25 71 42 67 60Z', fill: 'leaf' },
    { d: circle(58, 65, 5), fill: 'chestLip' },
    { d: circle(67, 67, 5), fill: 'chest' },
    { d: circle(62, 72, 4.5), fill: 'chest' },
  ],
};

const books: Art = {
  w: 120,
  h: 140,
  parts: [
    { d: ellipse(60, 133, 42, 6), fill: 'pathDeco' },
    { d: rect(14, 104, 92, 24, 6), fill: 'unitB1' },
    { d: rect(14, 116, 92, 12, 5), fill: 'unitB1Lip' },
    { d: rect(97, 107, 6, 17, 2), fill: 'pageWhite' },
    { d: rect(22, 80, 82, 24, 6), fill: 'unitB2' },
    { d: rect(22, 92, 82, 12, 5), fill: 'unitB2Lip' },
    { d: rect(95, 83, 6, 17, 2), fill: 'pageWhite' },
    { d: rect(17, 56, 84, 24, 6), fill: 'unitA2' },
    { d: rect(17, 68, 84, 12, 5), fill: 'unitA2Lip' },
    { d: rect(92, 59, 6, 17, 2), fill: 'pageWhite' },
    { d: circle(58, 44, 12), fill: 'unitC2' },
    { d: 'M52 52a12 12 0 0 0 18 -6a12 12 0 0 1 -18 6Z', fill: 'unitC2Lip' },
    { d: rect(57, 26, 3, 9, 1.5), fill: 'trunk' },
    { d: 'M59 31C61 24 69 23 72 25C68 30 64 32 59 31Z', fill: 'leaf' },
  ],
};

const lantern: Art = {
  w: 120,
  h: 150,
  parts: [
    { d: circle(60, 86, 46), fill: 'chestGlow' },
    { d: ellipse(60, 143, 28, 5), fill: 'pathDeco' },
    { d: circle(60, 20, 7), fill: 'chestDark' },
    { d: 'M42 44L78 44L70 28L50 28Z', fill: 'chestLip' },
    { d: 'M38 46L82 46L88 96L76 128L44 128L32 96Z', fill: 'chest' },
    { d: 'M60 46L82 46L88 96L76 128L60 128Z', fill: 'chestLip' },
    { d: 'M48 56L72 56L76 94L68 116L52 116L44 94Z', fill: 'pageWhite' },
    { d: 'M60 72C67 82 69 92 60 102C51 92 53 82 60 72Z', fill: 'unitC1' },
    { d: 'M60 84C63 89 64 94 60 99C56 94 57 89 60 84Z', fill: 'chest' },
    { d: rect(38, 126, 44, 11, 4), fill: 'chestLip' },
  ],
};

const plant: Art = {
  w: 120,
  h: 140,
  parts: [
    { d: ellipse(60, 134, 32, 5), fill: 'pathDeco' },
    { d: 'M60 92C40 80 30 56 38 34C52 50 60 70 60 92Z', fill: 'leafLip' },
    { d: 'M60 92C80 80 90 56 82 34C68 50 60 70 60 92Z', fill: 'leafLip' },
    { d: 'M60 92C47 70 49 40 60 20C71 40 73 70 60 92Z', fill: 'leaf' },
    { d: 'M60 95C38 93 22 81 17 64C36 63 52 76 60 95Z', fill: 'leaf' },
    { d: 'M60 95C82 93 98 81 103 64C84 63 68 76 60 95Z', fill: 'leaf' },
    { d: 'M38 94L82 94L77 131L43 131Z', fill: 'unitC1' },
    { d: 'M60 94L82 94L77 131L60 131Z', fill: 'unitC1Lip' },
    { d: rect(33, 88, 54, 12, 4), fill: 'unitC1' },
    { d: rect(33, 95, 54, 5, 2.5), fill: 'unitC1Lip' },
  ],
};

const stars: Art = {
  w: 120,
  h: 120,
  parts: [
    { d: star(60, 62, 28), fill: 'chestLip' },
    { d: star(60, 57, 28), fill: 'chest' },
    { d: star(22, 30, 11), fill: 'chestLip' },
    { d: star(22, 28, 11), fill: 'chest' },
    { d: star(98, 90, 13), fill: 'chestLip' },
    { d: star(98, 88, 13), fill: 'chest' },
    { d: circle(96, 30, 3), fill: 'chest' },
    { d: circle(26, 92, 2.5), fill: 'chest' },
  ],
};

const cloudSun: Art = {
  w: 140,
  h: 110,
  parts: [
    { d: circle(94, 44, 26), fill: 'chestLip' },
    { d: circle(94, 40, 26), fill: 'chest' },
    { d: circle(40, 76, 20), fill: 'cloudLip' },
    { d: circle(66, 64, 26), fill: 'cloudLip' },
    { d: circle(93, 78, 18), fill: 'cloudLip' },
    { d: rect(20, 76, 92, 20, 10), fill: 'cloudLip' },
    { d: circle(40, 70, 20), fill: 'cloud' },
    { d: circle(66, 58, 26), fill: 'cloud' },
    { d: circle(93, 72, 18), fill: 'cloud' },
    { d: rect(20, 70, 92, 20, 10), fill: 'cloud' },
  ],
};

/** Decorations placed beside the trail, one per unit, in rotation. */
export const PATH_DECOS: readonly Art[] = [palm, books, lantern, plant, stars, cloudSun];

const chestBase: ArtPart[] = [
  { d: ellipse(50, 93, 38, 5), fill: 'pathDeco' },
  { d: rect(12, 50, 76, 40, 8), fill: 'chestWoodLip' },
  { d: rect(12, 48, 76, 36, 8), fill: 'chestWood' },
  { d: rect(24, 48, 9, 42, 3), fill: 'chest' },
  { d: rect(67, 48, 9, 42, 3), fill: 'chest' },
  { d: rect(10, 44, 80, 9, 4), fill: 'chestLip' },
];

/** A chest: wooden body, gold bands, a lock and a gem; open it shows coins and a glow. */
export const CHEST_CLOSED: Art = {
  w: 100,
  h: 100,
  parts: [
    ...chestBase,
    { d: 'M12 46L12 34C12 18 26 12 50 12C74 12 88 18 88 34L88 46Z', fill: 'chestWood' },
    { d: rect(24, 13, 9, 34, 3), fill: 'chest' },
    { d: rect(67, 13, 9, 34, 3), fill: 'chest' },
    { d: rect(10, 41, 80, 7, 3.5), fill: 'chest' },
    { d: rect(18, 20, 18, 4, 2), fill: 'heroOverlay' },
    { d: rect(40, 38, 20, 24, 5), fill: 'chest' },
    { d: rect(40, 54, 20, 8, 4), fill: 'chestLip' },
    { d: circle(50, 47, 3.5), fill: 'chestDark' },
    { d: rect(48.5, 48, 3, 8, 1.5), fill: 'chestDark' },
    { d: circle(50, 24, 5), fill: 'unitC2' },
  ],
};

export const CHEST_OPEN: Art = {
  w: 100,
  h: 100,
  parts: [
    { d: circle(50, 40, 42), fill: 'chestGlow' },
    { d: 'M14 40L20 8C24 3 76 3 80 8L86 40Z', fill: 'chestWoodLip' },
    { d: rect(16, 34, 68, 8, 3), fill: 'chestLip' },
    ...chestBase.slice(0, 1),
    { d: circle(37, 46, 8), fill: 'chestLip' },
    { d: circle(37, 44, 8), fill: 'chest' },
    { d: circle(63, 46, 8), fill: 'chestLip' },
    { d: circle(63, 44, 8), fill: 'chest' },
    { d: circle(50, 42, 9), fill: 'chestLip' },
    { d: circle(50, 40, 9), fill: 'chest' },
    ...chestBase.slice(1),
    { d: rect(40, 52, 20, 18, 5), fill: 'chest' },
    { d: circle(50, 60, 3.5), fill: 'chestDark' },
  ],
};

/** Locked artwork: every colour becomes the locked grey (face, lip or icon shade). */
export function lockedToken(t: ArtToken): ArtToken {
  if (t === 'pathDeco' || t === 'heroOverlay') return t;
  if (t === 'chestGlow') return 'pathDeco';
  if (t === 'chestDark' || t === 'unitC2') return 'nodeLockedIcon';
  if (/Lip$/.test(t)) return 'nodeLockedLip';
  return 'nodeLocked';
}
