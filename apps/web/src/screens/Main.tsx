import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { En, Foot, Mascot } from '../components/ui';
import { useAccount } from '../lib/account';

export default function Main() {
  const { session } = useAccount();
  return (
    <div className="screen has-foot2">
      <div className="hero" style={{ height: 560, borderRadius: '0 0 40px 40px', position: 'relative', overflow: 'hidden', flex: 'none' }}>
        <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'var(--accent)', left: -70, top: 150, opacity: 0.95 }} />
        <div style={{ position: 'absolute', width: 420, height: 420, borderRadius: '50%', border: '2px solid var(--heroRing)', left: -130, top: 90 }} />
        <Mascot alt={ar.mascotAlt} style={{ position: 'absolute', left: 34, bottom: -20, height: 420 }} />
        <div style={{ position: 'absolute', right: 24, top: 96, width: 180, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <En className="chip chip-hero" style={{ alignSelf: 'flex-start' }}>
            {ar.goodMorningEn}
          </En>
          <h1 className="d" style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.25 }}>
            {ar.appName}
          </h1>
          <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--onHeroMuted)' }}>
            إنكليزي كل صباح، 15 دقيقة بس، من <En>A1</En> لحد <En>C2</En>
          </p>
        </div>
      </div>
      <div style={{ padding: '28px 24px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {ar.featureChips.map((c) => (
            <span key={c} className="chip chip-sm chip-tint">
              {c}
            </span>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.7 }}>
          {ar.placementIntro}
        </p>
      </div>
      <Foot>
        <Link className="btn btn-primary" to="/placement">
          {ar.startPlacement}
        </Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 8 }}>
          <Link to="/join?from=main" className="d link-btn" style={{ fontSize: 13, padding: '6px 4px', whiteSpace: 'nowrap' }}>
            {ar.haveGroupCode}
          </Link>
          {session ? (
            <span className="muted" style={{ fontSize: 13, padding: '6px 8px', alignSelf: 'center' }}>
              {ar.signedInAs} <En>{session.email}</En>
            </span>
          ) : (
            <Link to="/auth" className="d link-btn" style={{ fontSize: 13, padding: '6px 4px', whiteSpace: 'nowrap' }}>
              {ar.haveAccount}
            </Link>
          )}
        </div>
      </Foot>
    </div>
  );
}
