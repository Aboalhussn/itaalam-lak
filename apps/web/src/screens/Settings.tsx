import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import ar, { formatTime } from '@itaalam/i18n';
import {
  createInitialState,
  eraseState,
  exportBackup,
  importBackup,
  leaveGroup,
  leaveGroupRemote,
  updateProfile,
  updateSettings,
  type Accent,
  type LessonMinutes,
  type Settings as S,
  type ThemePref,
} from '@itaalam/core';
import { storage, useApp } from '../lib/store';
import { askNotificationPermission } from '../lib/notify';
import { supabase } from '../lib/sync';
import { useAccount } from '../lib/account';
import { En, Header, Option, Sheet } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { TimePicker } from '../components/TimePicker';
import { playSfx } from '../lib/sfx';
import { englishVoices, setPreferredVoice, speak } from '../lib/speech';

type Picker = { title: string; options: { value: string; label: string; sub?: string; en?: boolean }[]; value: string; onPick: (v: string) => void; keepOpen?: boolean } | null;

function Row({ icon, label, value, onClick, danger, children }: { icon: IconName; label: string; value?: ReactNode; onClick?: () => void; danger?: boolean; children?: ReactNode }) {
  const content = (
    <>
      <span style={{ color: danger ? 'var(--alert)' : 'var(--muted)', display: 'flex' }}><Icon name={icon} /></span>
      <span style={{ flex: 1, fontSize: 15, color: danger ? 'var(--alert)' : 'var(--text)', textAlign: 'start' }}>{label}</span>
      {value !== undefined && (
        <span style={{ fontSize: 14, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
          {value}
          {onClick && <Icon name="chevronLeft" size={18} />}
        </span>
      )}
      {children}
    </>
  );
  const style = { display: 'flex', alignItems: 'center', gap: 12, minHeight: 54, padding: '0 14px', width: '100%', background: 'none', border: 0, cursor: onClick ? 'pointer' : 'default', font: 'inherit' } as const;
  return onClick ? <button style={style} onClick={onClick}>{content}</button> : <div style={style}>{content}</div>;
}

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <p className="d" style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)', padding: '0 6px' }}>{title}</p>
      <div className="card" style={{ borderRadius: 20 }}>
        {children.filter(Boolean).map((c, i) => (
          <div key={i}>
            {i > 0 && <div style={{ height: 1.5, background: 'var(--line)', margin: '0 14px' }} />}
            {c}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Settings() {
  const { state, update, replace } = useApp();
  const account = useAccount();
  const nav = useNavigate();
  const [picker, setPicker] = useState<Picker>(null);
  const voices = englishVoices(state.settings.accent);
  const voiceLabel = (state.settings.voiceId && voices.find((v) => v.voiceURI === state.settings.voiceId)?.name) || ar.voiceAuto;
  const openVoices = () =>
    setPicker({
      title: ar.voice, value: state.settings.voiceId ?? '', keepOpen: true,
      options: [{ value: '', label: ar.voiceAuto }, ...voices.slice(0, 24).map((v) => ({ value: v.voiceURI, label: v.name, en: true, sub: v.lang }))],
      onPick: (v) => {
        set({ voiceId: v || null });
        setPreferredVoice(v || null);
        speak(ar.voicePreview, { accent: state.settings.accent, rate: 0.95 });
      },
    });
  const [erase, setErase] = useState(false);
  const [eraseText, setEraseText] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = (p: Partial<S>) => update((s) => updateSettings(s, p));
  const t = formatTime(state.profile.reminderTime);
  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 2500);
  };

  const doExport = () => {
    const blob = new Blob([exportBackup(state, Date.now())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `itaalam-lak-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const doImport = async (f: File) => {
    try {
      replace(importBackup(await f.text(), Date.now()));
      flash(ar.importDone);
    } catch {
      flash(ar.importFailed);
    }
  };

  return (
    <div className="screen" style={{ paddingBottom: 40 }}>
      <Header title={ar.settings} back="/profile" />
      <div style={{ padding: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {account.available && (
          <Group title={ar.account}>
            {account.session
              ? [
                  <Row key="u" icon="user" label={ar.signedInAs} value={<En>{account.session.email}</En>} />,
                  <Row key="s" icon="cloud" label={account.status === 'syncing' ? ar.syncing : account.status === 'error' ? ar.authErrors.network! : ar.synced} value={ar.syncNow} onClick={() => void account.syncNow()} />,
                  <Row key="o" icon="logout" label={ar.logout} onClick={() => void account.logout()} />,
                ]
              : [<Row key="l" icon="user" label={ar.loginOrSignup} value="" onClick={() => nav('/auth')} />]}
          </Group>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p className="d" style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)', padding: '0 6px' }} id="len-l">{ar.lessonLength}</p>
          <div className="card" style={{ display: 'flex', borderRadius: 999, padding: 4 }} role="group" aria-labelledby="len-l">
            {([10, 15, 20] as LessonMinutes[]).map((m) => (
              <button key={m} className="chip" aria-pressed={state.settings.lessonMinutes === m} onClick={() => set({ lessonMinutes: m })}
                style={{ flex: 1, justifyContent: 'center', cursor: 'pointer', background: state.settings.lessonMinutes === m ? 'var(--primary)' : 'transparent', color: state.settings.lessonMinutes === m ? 'var(--onPrimary)' : 'var(--text)', minHeight: 44 }}>
                {ar.minShort(m)}
              </button>
            ))}
          </div>
        </div>
        <Group title={ar.lessonSection}>
          {[
            <Row key="r" icon="bell" label={ar.morningReminder}>
              <button role="switch" aria-checked={state.profile.reminderOn} aria-label={ar.morningReminder}
                onClick={async () => {
                  const on = !state.profile.reminderOn;
                  if (on && !(await askNotificationPermission())) flash(ar.notifDenied);
                  update((s) => updateProfile(s, { reminderOn: on }));
                }}
                style={{ width: 52, height: 30, borderRadius: 15, border: 0, cursor: 'pointer', background: state.profile.reminderOn ? 'var(--primary)' : 'var(--line)', position: 'relative', flex: 'none' }}>
                <span style={{ position: 'absolute', top: 3, [state.profile.reminderOn ? 'left' : 'right']: 3, width: 24, height: 24, borderRadius: '50%', background: 'var(--onPrimary)' }} />
              </button>
            </Row>,
            <Row key="t" icon="clock" label={ar.reminderTimeRow} value={<><En>{t.time}</En>&#160;{t.period}</>} onClick={() => setTimeOpen(true)} />,
            <Row key="i" icon="moon" label={ar.dynamicIcon}>
              <button role="switch" aria-checked={state.settings.dynamicIcon} aria-label={ar.dynamicIcon}
                onClick={() => set({ dynamicIcon: !state.settings.dynamicIcon })}
                style={{ width: 52, height: 30, borderRadius: 15, border: 0, cursor: 'pointer', background: state.settings.dynamicIcon ? 'var(--primary)' : 'var(--line)', position: 'relative', flex: 'none' }}>
                <span style={{ position: 'absolute', top: 3, [state.settings.dynamicIcon ? 'left' : 'right']: 3, width: 24, height: 24, borderRadius: '50%', background: 'var(--onPrimary)' }} />
              </button>
            </Row>,
            <p key="in" className="muted" style={{ fontSize: 12, lineHeight: 1.6, padding: '0 14px 12px' }}>{ar.dynamicIconWebNote}</p>,
            <Row key="e" icon="globe" label={ar.explainLang} value={ar.explainModes[state.settings.explainMode]} onClick={() => setPicker({
              title: ar.explainLang, value: state.settings.explainMode,
              options: (['auto', 'ar', 'mixed', 'en'] as const).map((v) => ({ value: v, label: ar.explainModes[v]!, sub: ar.explainModeHelp[v] })),
              onPick: (v) => set({ explainMode: v as S['explainMode'] }),
            })} />,
          ]}
        </Group>
        <Group title={ar.soundLook}>
          {[
            <Row key="a" icon="headphones" label={ar.accent} value={ar.accents[state.settings.accent]} onClick={() => setPicker({
              title: ar.accent, value: state.settings.accent,
              options: (['en-US', 'en-GB'] as Accent[]).map((v) => ({ value: v, label: ar.accents[v]! })),
              onPick: (v) => set({ accent: v as Accent }),
            })} />,
            <Row key="v" icon="speaker" label={ar.voice} value={voiceLabel} onClick={openVoices} />,
            <Row key="s" icon="bolt" label={ar.soundEffects}>
              <button role="switch" aria-checked={state.settings.soundEffects} aria-label={ar.soundEffects}
                onClick={() => { const on = !state.settings.soundEffects; set({ soundEffects: on }); if (on) playSfx('correct'); }}
                style={{ width: 52, height: 30, borderRadius: 15, border: 0, cursor: 'pointer', background: state.settings.soundEffects ? 'var(--primary)' : 'var(--line)', position: 'relative', flex: 'none' }}>
                <span style={{ position: 'absolute', top: 3, [state.settings.soundEffects ? 'left' : 'right']: 3, width: 24, height: 24, borderRadius: '50%', background: 'var(--onPrimary)' }} />
              </button>
            </Row>,
            <Row key="m" icon="moon" label={ar.theme} value={ar.themes[state.settings.theme]} onClick={() => setPicker({
              title: ar.theme, value: state.settings.theme,
              options: (['system', 'light', 'dark'] as ThemePref[]).map((v) => ({ value: v, label: ar.themes[v]! })),
              onPick: (v) => set({ theme: v as ThemePref }),
            })} />,
          ]}
        </Group>
        <Group title={ar.data}>
          {[
            <Row key="x" icon="download" label={ar.backup} value={ar.export} onClick={doExport} />,
            <Row key="i" icon="upload" label={ar.restoreBackup} value={ar.import} onClick={() => file.current?.click()} />,
            <Row key="l" icon="logout" label={ar.leaveGroup} value={state.profile.groupCode ? <En>{state.profile.groupCode}</En> : ar.noGroup} onClick={state.profile.groupCode ? () => setLeaving(true) : () => nav('/leaderboard')} />,
            <Row key="d" icon="trash" label={ar.eraseAll} danger onClick={() => setErase(true)} />,
          ]}
        </Group>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && void doImport(e.target.files[0])} />
      </div>

      {toast && <div role="status" style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--text)', color: 'var(--page)', padding: '10px 18px', borderRadius: 999, fontSize: 14, zIndex: 50 }}>{toast}</div>}

      {picker && (
        <Sheet label={picker.title} onClose={() => setPicker(null)}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{picker.title}</h2>
          <div className="options">
            {picker.options.map((o) => (
              <div key={o.value} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <Option lang={o.en ? 'en' : 'ar'} state={o.value === picker.value ? 'selected' : 'idle'} onClick={() => { picker.onPick(o.value); if (picker.keepOpen) setPicker({ ...picker, value: o.value }); else setPicker(null); }}>{o.label}</Option>
                {o.sub && <p className="muted" style={{ fontSize: 12, padding: '0 8px' }}>{o.sub}</p>}
              </div>
            ))}
          </div>
        </Sheet>
      )}
      {timeOpen && <TimePicker value={state.profile.reminderTime} onClose={() => setTimeOpen(false)} onPick={(v) => update((s) => updateProfile(s, { reminderTime: v }))} />}
      {leaving && (
        <Sheet label={ar.leaveGroup} onClose={() => setLeaving(false)}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.leaveGroup}</h2>
          <p className="muted"><En>{state.profile.groupCode}</En></p>
          <button className="btn btn-alert" onClick={async () => {
            if (supabase) await leaveGroupRemote(state, supabase).catch(() => {});
            update(leaveGroup);
            setLeaving(false);
          }}>{ar.leaveGroup}</button>
          <button className="btn btn-ghost" onClick={() => setLeaving(false)}>{ar.cancel}</button>
        </Sheet>
      )}
      {erase && (
        <Sheet label={ar.eraseTitle} onClose={() => setErase(false)}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.eraseTitle}</h2>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{ar.eraseText}</p>
          <input className="input" value={eraseText} onChange={(e) => setEraseText(e.target.value)} placeholder={ar.eraseWord} aria-label={ar.eraseText} />
          <button className="btn btn-alert" disabled={eraseText.trim() !== ar.eraseWord} onClick={async () => {
            await eraseState(storage);
            await account.logout();
            replace(createInitialState(Date.now()));
            nav('/', { replace: true });
          }}>{ar.eraseAll}</button>
          <button className="btn btn-ghost" onClick={() => setErase(false)}>{ar.cancel}</button>
        </Sheet>
      )}
    </div>
  );
}
