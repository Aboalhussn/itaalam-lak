import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import ar, { formatTime } from '@itaalam/i18n';
import { completeOnboarding, normalizeGroupCode } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { useAccount } from '../src/lib/account';
import { syncReminder } from '../src/lib/notify';
import { Btn, Header, Input, Screen, T, Toggle } from '../src/ui/kit';
import { TimePicker } from '../src/ui/TimePicker';

const TIMES = ['07:00', '08:00', '20:00', '21:00'];

export default function Join() {
  const { state, update } = useApp();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { session } = useAccount();
  const [name, setName] = useState(state.profile.name || session?.name || '');
  const [time, setTime] = useState(state.profile.reminderTime);
  const [timeOpen, setTimeOpen] = useState(false);
  const [code, setCode] = useState(state.profile.groupCode ?? '');
  const [err, setErr] = useState<{ name?: string; code?: string }>({});
  const save = () => {
    const e: typeof err = {};
    if (!name.trim()) e.name = ar.nameRequired;
    const group = code.trim() ? normalizeGroupCode(code) : null;
    if (code.trim() && !group) e.code = ar.codeInvalid;
    setErr(e);
    if (e.name || e.code) return;
    update((s) => completeOnboarding(s, { name, reminderTime: time, groupCode: group }));
    void syncReminder(true, time);
    router.replace('/path');
  };
  return (
    <Screen foot={<Btn title={ar.saveAndStart} onPress={save} />}>
      <Header title={ar.lastStep} onBack={() => (router.canGoBack() ? router.back() : router.replace(from === 'main' ? '/' : '/placement-result'))} />
      <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 22 }}>
        <View style={{ gap: 8 }}>
          <T d w={600} size={14}>{ar.yourName}</T>
          <Input value={name} onChangeText={setName} placeholder={ar.namePlaceholder} maxLength={30} invalid={!!err.name} accessibilityLabel={ar.yourName} autoComplete="given-name" />
          {err.name && <ErrorText text={err.name} />}
        </View>
        <View style={{ gap: 10 }}>
          <T d w={600} size={14}>{ar.reminderTime}</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {TIMES.map((t) => {
              const f = formatTime(t);
              return <Toggle key={t} en label={`${f.time} ${f.period}`} on={time === t} onPress={() => setTime(t)} />;
            })}
            {(() => {
              const custom = !TIMES.includes(time);
              const f = formatTime(time);
              return <Toggle label={custom ? `\u2066${f.time}\u2069 ${f.period}` : ar.otherTime} on={custom} onPress={() => setTimeOpen(true)} />;
            })()}
          </View>
          <T size={13} muted>{ar.reminderHint}</T>
        </View>
        <View style={{ gap: 8 }}>
          <T d w={600} size={14}>{ar.groupCodeLabel}</T>
          <Input en value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="ITL-4821" autoCapitalize="characters" maxLength={8} autoFocus={from === 'main'} invalid={!!err.code} accessibilityLabel={ar.groupCodeLabel} />
          {err.code && <ErrorText text={err.code} />}
          <T size={13} muted>{ar.groupPrivacy}</T>
        </View>
      </View>
      <TimePicker visible={timeOpen} value={time} onClose={() => setTimeOpen(false)} onPick={setTime} />
    </Screen>
  );
}

function ErrorText({ text }: { text: string }) {
  const c = useColors();
  return <T size={13} color={c.alert}>{text}</T>;
}
