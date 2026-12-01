import { lockedToken, type Art } from '@itaalam/theme';

/** Draws one of the shared path illustrations with the theme's CSS variables. */
export function ArtView({ art, width, locked }: { art: Art; width: number; locked?: boolean }) {
  return (
    <svg width={width} height={(width * art.h) / art.w} viewBox={`0 0 ${art.w} ${art.h}`} aria-hidden="true">
      {art.parts.map((p, i) => <path key={i} d={p.d} fill={`var(--${locked ? lockedToken(p.fill) : p.fill})`} />)}
    </svg>
  );
}
