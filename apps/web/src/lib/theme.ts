import { cssVars, type Scheme } from '@itaalam/theme';
import type { ThemePref } from '@itaalam/core';

/** Writes the light and dark token sets as CSS variables. Dark = designed palette, never an invert. */
export function installThemeVars() {
  const el = document.createElement('style');
  el.id = 'itaalam-tokens';
  el.textContent = `:root{${cssVars('light')}color-scheme:light}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${cssVars('dark')}color-scheme:dark}}
:root[data-theme="dark"]{${cssVars('dark')}color-scheme:dark}`;
  document.head.appendChild(el);
}

export function applyThemePref(pref: ThemePref) {
  const root = document.documentElement;
  if (pref === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', pref);
}

export function currentScheme(): Scheme {
  const t = document.documentElement.getAttribute('data-theme');
  if (t === 'light' || t === 'dark') return t;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
