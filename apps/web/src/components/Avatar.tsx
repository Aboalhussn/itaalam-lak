import type { CSSProperties } from 'react';

/** The learner's photo, or the first letter of the name on a coloured circle. */
export function Avatar({ name, photo, size = 56, style }: { name: string; photo?: string | null; size?: number; style?: CSSProperties }) {
  const base: CSSProperties = { width: size, height: size, borderRadius: '50%', flex: 'none' };
  if (photo) return <img src={photo} alt="" style={{ ...base, objectFit: 'cover', background: 'var(--field)', ...style }} />;
  return (
    <span className="d" aria-hidden="true" style={{ ...base, background: 'var(--primary)', color: 'var(--onPrimary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: Math.round(size * 0.4), fontWeight: 800, ...style }}>
      {name.trim().charAt(0)}
    </span>
  );
}
