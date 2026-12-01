import Svg, { Path } from 'react-native-svg';
import { lockedToken, type Art } from '@itaalam/theme';
import { useColors } from '../lib/theme';

/** Draws one of the shared path illustrations with the current palette. */
export function ArtView({ art, width, locked }: { art: Art; width: number; locked?: boolean }) {
  const c = useColors();
  return (
    <Svg width={width} height={(width * art.h) / art.w} viewBox={`0 0 ${art.w} ${art.h}`}>
      {art.parts.map((p, i) => <Path key={i} d={p.d} fill={String(c[locked ? lockedToken(p.fill) : p.fill])} />)}
    </Svg>
  );
}
