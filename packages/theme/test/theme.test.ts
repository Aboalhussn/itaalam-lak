import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { palettes, cssVars } from '../src/index';
import local from '../src/theme.json';

describe('theme', () => {
  it('matches docs/theme.json exactly', () => {
    const docs = JSON.parse(readFileSync(fileURLToPath(new URL('../../../docs/theme.json', import.meta.url)), 'utf8'));
    expect(local).toEqual(docs);
  });
  it('light and dark define the same token names', () => {
    expect(Object.keys(palettes.light).sort()).toEqual(Object.keys(palettes.dark).sort());
  });
  it('emits css variables', () => {
    expect(cssVars('light')).toContain('--page:#F7F6FA;');
    expect(cssVars('dark')).toContain('--primary:#6A5AE8;');
  });
});
