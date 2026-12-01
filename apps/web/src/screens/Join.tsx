import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ar, { formatTime } from '@itaalam/i18n';
import { completeOnboarding, normalizeGroupCode } from '@itaalam/core';
import { useApp } from '../lib/store';
import { askNotificationPermission } from '../lib/notify';
import { En, Foot, Header } from '../components/ui';
import { useAccount } from '../lib/account';
import { TimePicker } from '../components/TimePicker';

const TIMES = ['07:00', '08:00', '20:00', '21:00'];

export default function Join() {
  const { state, update } = useApp();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const fromMain = params.get('from') === 'main';
  const { session } = useAccount();
  const [name, setName] = useState(state.profile.name || session?.name || '');
  const [time, setTime] = useState(state.profile.reminderTime);
  const [timeOpen, setTimeOpen] = useState(false);
  const [code, setCode] = useState(state.profile.groupCode ?? '');
  const [err, setErr] = useState<{ name?: string; code?: string }>({});

  const save = async () => {
    const e: typeof err = {};
    if (!name.trim()) e.name = ar.nameRequired;
    const group = code.trim() ? normalizeGroupCode(code) : null;
    if (code.trim() && !group) e.code = ar.codeInvalid;
    setErr(e);
    if (e.name || e.code) return;
    update((s) => completeOnboarding(s, { name, reminderTime: time, groupCode: group }));
    void askNotificationPermission();
    nav('/home', { replace: true });
  };

  return (
    <div className="screen has-foot">
      <Header title={ar.lastStep} back={fromMain ? '/' : '/placement/result'} />
      <div className="body" style={{ gap: 22 }}>
        <label className="label">
          <span className="d">{ar.yourName}</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={ar.namePlaceholder}
            autoComplete="given-name"
            maxLength={30}
            aria-invalid={!!err.name}
          />
          {err.name && <span className="error-text">{err.name}</span>}
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="d" style={{ fontSize: 14, fontWeight: 600 }} id="time-label">
            {ar.reminderTime}
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="group" aria-labelledby="time-label">
            {TIMES.map((t) => {
              const f = formatTime(t);
              return (
                <button key={t} className="chip chip-toggle en" style={{ height: 44, padding: '0 12px' }} aria-pressed={time === t} onClick={() => setTime(t)}>
                  {`${f.time} ${f.period}`}
                </button>
              );
            })}
            <button className="chip chip-toggle d" style={{ height: 44, padding: '0 12px' }} aria-pressed={!TIMES.includes(time)} onClick={() => setTimeOpen(true)}>
              {TIMES.includes(time) ? ar.otherTime : <><En>{formatTime(time).time}</En>&#160;{formatTime(time).period}</>}
            </button>
          </div>
          <p className="muted" style={{ fontSize: 13 }}>{ar.reminderHint}</p>
          {timeOpen && <TimePicker value={time} onClose={() => setTimeOpen(false)} onPick={setTime} />}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="label">
            <span className="d">{ar.groupCodeLabel}</span>
            <input
              className="input en"
              dir="ltr"
              style={{ textAlign: 'right' }}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ITL-4821"
              autoCapitalize="characters"
              autoFocus={fromMain}
              maxLength={8}
              aria-invalid={!!err.code}
            />
          </label>
          {err.code && <span className="error-text">{err.code}</span>}
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{ar.groupPrivacy}</p>
        </div>
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={save}>
          {ar.saveAndStart}
        </button>
      </Foot>
    </div>
  );
}
