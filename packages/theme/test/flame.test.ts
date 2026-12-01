import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FLAME_GLOW, FLAME_PATHS, FLAME_SPARKS, FLAME_TIERS } from '../src/flame';

const svg = (t: number) => readFileSync(fileURLToPath(new URL(`../../../assets/brand/flame/flame-t${t}.svg`, import.meta.url)), 'utf8');
const attr = (s: string, id: string, name: string) => s.match(new RegExp(`id="${id}"[^>]*?\\s${name}="([^"]+)"`))?.[1];

describe('flame data matches assets/brand/flame/*.svg', () => {
  FLAME_TIERS.forEach((art, t) => {
    it(`t${t}`, () => {
      const s = svg(t);
      const tf = s.match(/id="flame" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/)!;
      expect([Number(tf[1]), Number(tf[2]), Number(tf[3])]).toEqual([art.tx, art.ty, art.scale]);
      expect(attr(s, 'outer', 'd')).toBe(FLAME_PATHS.outer);
      if (art.outline) {
        expect(attr(s, 'outer', 'stroke')).toBe(art.outline.stroke);
        expect(attr(s, 'outer', 'stroke-width')).toBe(String(art.outline.width));
      } else expect(attr(s, 'outer', 'fill')).toBe(art.outer);
      expect(attr(s, 'mid', 'fill')).toBe(art.mid);
      if (art.mid) expect(attr(s, 'mid', 'd')).toBe(FLAME_PATHS.mid);
      expect(attr(s, 'core', 'fill')).toBe(art.core);
      if (art.core) expect(attr(s, 'core', 'd')).toBe(FLAME_PATHS.core);
      expect(attr(s, 'sparks', 'fill')).toBe(art.sparks);
      if (art.sparks) {
        const circles = [...s.split('id="sparks"')[1]!.matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => ({ cx: +m[1]!, cy: +m[2]!, r: +m[3]! }));
        expect(circles).toEqual(FLAME_SPARKS);
      }
      expect(attr(s, 'glow', 'fill')).toBe(art.glow?.fill);
      if (art.glow) {
        expect(Number(attr(s, 'glow', 'opacity'))).toBe(art.glow.opacity);
        expect([attr(s, 'glow', 'cx'), attr(s, 'glow', 'cy'), attr(s, 'glow', 'r')].map(Number)).toEqual([FLAME_GLOW.cx, FLAME_GLOW.cy, FLAME_GLOW.r]);
      }
      expect(attr(s, 'crown', 'fill')).toBe(art.crown);
      if (art.crown) expect(attr(s, 'crown', 'd')).toBe(FLAME_PATHS.crown);
    });
  });
});
