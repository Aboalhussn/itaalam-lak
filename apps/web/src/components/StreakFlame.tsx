import type { CSSProperties } from 'react';
import { FLAME_GLOW, FLAME_MOTION, FLAME_PATHS, FLAME_SPARKS, FLAME_TIERS } from '@itaalam/theme';
import type { FlameTier } from '@itaalam/core';

/**
 * Streak flame from assets/brand/flame (inline SVG, same layers and ids).
 * Animation lives in styles.css (.sf-*) and is switched off by prefers-reduced-motion.
 */
export function StreakFlame({ tier, size = 20, label, animate = true, className = '' }: { tier: FlameTier; size?: number; label?: string; animate?: boolean; className?: string }) {
  const art = FLAME_TIERS[tier]!;
  const motion = FLAME_MOTION[tier]!;
  const style = { '--amp': motion.amp, '--dur': `${motion.ms}ms` } as CSSProperties;
  const live = animate && tier > 0;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`sf ${live ? 'sf-live' : ''} sf-t${tier} ${className}`}
      style={style}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      data-tier={tier}
    >
      {art.glow && <circle className="sf-glow" cx={FLAME_GLOW.cx} cy={FLAME_GLOW.cy} r={FLAME_GLOW.r} fill={art.glow.fill} opacity={art.glow.opacity} />}
      <g transform={`translate(${art.tx} ${art.ty}) scale(${art.scale})`}>
        <g className="sf-flame">
          {art.outline ? (
            <path d={FLAME_PATHS.outer} fill="none" stroke={art.outline.stroke} strokeWidth={art.outline.width} strokeLinejoin="round" />
          ) : (
            <path d={FLAME_PATHS.outer} fill={art.outer} />
          )}
          {art.mid && <path d={FLAME_PATHS.mid} fill={art.mid} />}
          {art.core && <path d={FLAME_PATHS.core} fill={art.core} />}
        </g>
      </g>
      {art.sparks && (
        <g fill={art.sparks}>
          {FLAME_SPARKS.map((s, i) => (
            <circle key={i} className={`sf-spark sf-spark-${i}`} cx={s.cx} cy={s.cy} r={s.r} />
          ))}
        </g>
      )}
      {art.crown && <path d={FLAME_PATHS.crown} fill={art.crown} />}
    </svg>
  );
}
