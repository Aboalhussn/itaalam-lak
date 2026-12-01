import ar from '@itaalam/i18n';
import { Header, Mascot, TabBar } from '../components/ui';

/** Temporary screen for tabs that land in a later phase. */
export default function Soon({ title }: { title: string }) {
  return (
    <div className="screen has-tabs">
      <Header title={title} />
      <div style={{ padding: '40px 32px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <div style={{ width: 220, height: 220, borderRadius: '50%', background: 'var(--tint)', position: 'relative', overflow: 'hidden' }}>
          <Mascot flip style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 18, height: 340 }} />
        </div>
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>قريباً</h2>
        <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{ar.appName}</p>
      </div>
      <TabBar />
    </div>
  );
}
