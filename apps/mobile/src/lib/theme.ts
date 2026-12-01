import { useColorScheme } from 'react-native';
import { palettes, type Palette } from '@itaalam/theme';
import { useApp } from './store';

/** Token palette for the current scheme. Dark mode = the designed dark set, never an invert. */
export function useColors(): Palette {
  const sys = useColorScheme();
  const { state } = useApp();
  const pref = state.settings.theme;
  const scheme = pref === 'system' ? (sys === 'dark' ? 'dark' : 'light') : pref;
  return palettes[scheme];
}

export function useScheme(): 'light' | 'dark' {
  const sys = useColorScheme();
  const { state } = useApp();
  const pref = state.settings.theme;
  return pref === 'system' ? (sys === 'dark' ? 'dark' : 'light') : pref;
}
