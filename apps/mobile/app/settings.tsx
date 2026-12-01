import { useState, type ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import ar, { formatTime } from '@itaalam/i18n';
import { createInitialState, eraseState, exportBackup, importBackup, leaveGroup, leaveGroupRemote, updateProfile, updateSettings, type Accent, type LessonMinutes, type Settings as S, type ThemePref } from '@itaalam/core';
import { storage, useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { syncReminder } from '../src/lib/notify';
import { englishVoices, type VoiceInfo } from '../src/lib/speech';
import { playSfx } from '../src/lib/sfx';
import * as Speech from 'expo-speech';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';
import { TimePicker } from '../src/ui/TimePicker';
import { supabase } from '../src/lib/sync';
import { useAccount } from '../src/lib/account';
import { Btn, Card, Header, Input, Option, Screen, Sheet, T } from '../src/ui/kit';
import { Icon, type IconName } from '../src/ui/Icon';

type Picker = { title: string; help?: string; options: { value: string; label: string; en?: boolean; sub?: string }[]; value: string; onPick: (v: string) => void; keepOpen?: boolean; extra?: ReactNode } | null;

function Row({ icon, label, value, onPress, danger, right }: { icon: IconName; label: string; value?: string; onPress?: () => void; danger?: boolean; right?: ReactNode }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 14 }}>
      <Icon name={icon} color={danger ? c.alert : c.muted} />
      <T style={{ flex: 1 }} color={danger ? c.alert : c.text}>{label}</T>
      {value !== undefined && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size={14} muted>{value}</T>
          {onPress && <Icon name="chevronLeft" size={18} color={c.muted} />}
        </View>
      )}
      {right}
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <T d w={700} size={13} muted style={{ paddingHorizontal: 6 }}>{title}</T>
      <Card radius={20}>
        {children.map((ch, i) => (
          <View key={i}>
            {i > 0 && <View style={{ height: 1.5, backgroundColor: c.line, marginHorizontal: 14 }} />}
            {ch}
          </View>
        ))}
      </Card>
    </View>
  );
}

export default function Settings() {
  const { state, update, replace } = useApp();
  const account = useAccount();
  const c = useColors();
  const [picker, setPicker] = useState<Picker>(null);
  const [erase, setErase] = useState(false);
  const [eraseText, setEraseText] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const [voices, setVoices] = useState<VoiceInfo[] | null>(null);
  const preview = (voice?: string) => {
    void Speech.stop();
    Speech.speak(ar.voicePreview, { language: state.settings.accent, ...(voice ? { voice } : {}), rate: 0.95 });
  };
  const openVoices = async () => {
    const list = voices ?? (await englishVoices(state.settings.accent));
    setVoices(list);
    setPicker({
      title: ar.voice, value: state.settings.voiceId ?? '', keepOpen: true,
      options: [{ value: '', label: ar.voiceAuto }, ...list.slice(0, 24).map((v) => ({ value: v.id, label: v.name, en: true, sub: `${v.language} · ${ar.voiceQuality[v.quality] ?? v.quality}` }))],
      onPick: (v) => { set({ voiceId: v || null }); preview(v || undefined); },
      extra: Platform.OS === 'android' ? (
        <>
          <T size={13} muted>{ar.betterVoicesHelp}</T>
          <Btn title={ar.betterVoices} kind="ghost" icon="download" onPress={() => void IntentLauncher.startActivityAsync('com.android.settings.TTS_SETTINGS').catch(() => {})} />
        </>
      ) : undefined,
    });
  };
  const voiceName = state.settings.voiceId ? (voices?.find((v) => v.id === state.settings.voiceId)?.name ?? ar.voice) : ar.voiceAuto;
  const set = (p: Partial<S>) => update((s) => updateSettings(s, p));
  const t = formatTime(state.profile.reminderTime);
  const doExport = async () => {
    const f = new File(Paths.cache, `itaalam-lak-backup-${new Date().toISOString().slice(0, 10)}.json`);
    if (f.exists) f.delete();
    f.create();
    f.write(exportBackup(state, Date.now()));
    await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: ar.backup });
  };
  const doImport = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    try {
      const next = importBackup(await new File(r.assets[0].uri).text(), Date.now());
      replace(next);
      void syncReminder(next.profile.reminderOn, next.profile.reminderTime);
      setMsg(ar.importDone);
    } catch {
      setMsg(ar.importFailed);
    }
  };
  return (
    <Screen pad={40}>
      <Header title={ar.settings} onBack={() => router.back()} />
      <View style={{ paddingTop: 18, paddingHorizontal: 20, gap: 14 }}>
        {account.available && (
          <Group title={ar.account}>
            {account.session
              ? [
                  <Row key="u" icon="user" label={ar.signedInAs} value={`\u2066${account.session.email}\u2069`} />,
                  <Row key="s" icon="cloud" label={account.status === 'syncing' ? ar.syncing : account.status === 'error' ? ar.authErrors.network! : ar.synced} value={ar.syncNow} onPress={() => void account.syncNow()} />,
                  <Row key="o" icon="logout" label={ar.logout} onPress={() => void account.logout()} />,
                ]
              : [<Row key="l" icon="user" label={ar.loginOrSignup} value="" onPress={() => router.push('/auth')} />]}
          </Group>
        )}
        <View style={{ gap: 6 }}>
          <T d w={700} size={13} muted style={{ paddingHorizontal: 6 }}>{ar.lessonLength}</T>
          <Card radius={999} style={{ flexDirection: 'row', padding: 4 }}>
            {([10, 15, 20] as LessonMinutes[]).map((m) => {
              const on = state.settings.lessonMinutes === m;
              return (
                <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => set({ lessonMinutes: m })} style={{ flex: 1, height: 44, borderRadius: 999, backgroundColor: on ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <T d w={600} size={13} center color={on ? c.onPrimary : c.text}>{ar.minShort(m)}</T>
                </Pressable>
              );
            })}
          </Card>
        </View>
        <Group title={ar.lessonSection}>
          {[
            <Row key="r" icon="bell" label={ar.morningReminder} right={
              <Switch accessibilityLabel={ar.morningReminder} value={state.profile.reminderOn} trackColor={{ true: c.primary, false: c.line }} thumbColor={c.onPrimary}
                onValueChange={async (on) => {
                  const ok = await syncReminder(on, state.profile.reminderTime);
                  if (!ok) setMsg(ar.notifDenied);
                  update((s) => updateProfile(s, { reminderOn: on && ok }));
                }} />
            } />,
            <Row key="t" icon="clock" label={ar.reminderTimeRow} value={`⁦${t.time}⁩ ${t.period}`} onPress={() => setTimeOpen(true)} />,
            <Row key="i" icon="moon" label={ar.dynamicIcon} right={
              <Switch accessibilityLabel={ar.dynamicIcon} value={state.settings.dynamicIcon} trackColor={{ true: c.primary, false: c.line }} thumbColor={c.onPrimary}
                onValueChange={(on) => set({ dynamicIcon: on })} />
            } />,
            <Row key="e" icon="globe" label={ar.explainLang} value={ar.explainModes[state.settings.explainMode]} onPress={() => setPicker({
              title: ar.explainLang, value: state.settings.explainMode,
              options: (['auto', 'ar', 'mixed', 'en'] as const).map((v) => ({ value: v, label: ar.explainModes[v]!, sub: ar.explainModeHelp[v] })),
              onPick: (v) => set({ explainMode: v as S['explainMode'] }),
            })} />,
          ]}
        </Group>
        <Group title={ar.soundLook}>
          {[
            <Row key="a" icon="headphones" label={ar.accent} value={ar.accents[state.settings.accent]} onPress={() => setPicker({
              title: ar.accent, value: state.settings.accent,
              options: (['en-US', 'en-GB'] as Accent[]).map((v) => ({ value: v, label: ar.accents[v]! })),
              onPick: (v) => set({ accent: v as Accent }),
            })} />,
            <Row key="v" icon="speaker" label={ar.voice} value={voiceName} onPress={() => void openVoices()} />,
            <Row key="s" icon="bolt" label={ar.soundEffects} right={
              <Switch accessibilityLabel={ar.soundEffects} value={state.settings.soundEffects} trackColor={{ true: c.primary, false: c.line }} thumbColor={c.onPrimary}
                onValueChange={(on) => { set({ soundEffects: on }); if (on) playSfx('correct'); }} />
            } />,
            <Row key="m" icon="moon" label={ar.theme} value={ar.themes[state.settings.theme]} onPress={() => setPicker({
              title: ar.theme, value: state.settings.theme,
              options: (['system', 'light', 'dark'] as ThemePref[]).map((v) => ({ value: v, label: ar.themes[v]! })),
              onPick: (v) => set({ theme: v as ThemePref }),
            })} />,
            <Row key="p" icon="mic" label={ar.offlinePack} value="" onPress={() => router.push('/speech-pack')} />,
          ]}
        </Group>
        <Group title={ar.data}>
          {[
            <Row key="x" icon="download" label={ar.backup} value={ar.export} onPress={() => void doExport()} />,
            <Row key="i" icon="upload" label={ar.restoreBackup} value={ar.import} onPress={() => void doImport()} />,
            <Row key="l" icon="logout" label={ar.leaveGroup} value={state.profile.groupCode ? `⁦${state.profile.groupCode}⁩` : ar.noGroup} onPress={state.profile.groupCode ? () => setLeaving(true) : () => router.replace('/leaderboard')} />,
            <Row key="d" icon="trash" label={ar.eraseAll} danger onPress={() => setErase(true)} />,
          ]}
        </Group>
        {msg && <T center size={14} color={c.link} live>{msg}</T>}
      </View>
      <Sheet visible={!!picker} label={picker?.title ?? ''} onClose={() => setPicker(null)}>
        <T d w={700} size={20}>{picker?.title ?? ''}</T>
        <View style={{ gap: 10 }}>
          {picker?.options.map((o) => (
            <View key={o.value} style={{ gap: 4 }}>
              <Option en={o.en} label={o.label} state={o.value === picker.value ? 'selected' : 'idle'} onPress={() => { picker.onPick(o.value); if (picker.keepOpen) setPicker({ ...picker, value: o.value }); else setPicker(null); }} />
              {o.sub && <T size={12} muted style={{ paddingHorizontal: 8 }}>{o.sub}</T>}
            </View>
          ))}
        </View>
        {picker?.extra}
      </Sheet>
      <TimePicker visible={timeOpen} value={state.profile.reminderTime} onClose={() => setTimeOpen(false)} onPick={(v) => {
        update((s) => updateProfile(s, { reminderTime: v }));
        void syncReminder(state.profile.reminderOn, v);
      }} />
      <Sheet visible={leaving} label={ar.leaveGroup} onClose={() => setLeaving(false)}>
        <T d w={700} size={20}>{ar.leaveGroup}</T>
        <T en muted>{state.profile.groupCode ?? ''}</T>
        <Btn title={ar.leaveGroup} kind="alert" onPress={async () => { if (supabase) await leaveGroupRemote(state, supabase).catch(() => {}); update(leaveGroup); setLeaving(false); }} />
        <Btn title={ar.cancel} kind="ghost" onPress={() => setLeaving(false)} />
      </Sheet>
      <Sheet visible={erase} label={ar.eraseTitle} onClose={() => setErase(false)}>
        <T d w={700} size={20}>{ar.eraseTitle}</T>
        <T size={15} muted>{ar.eraseText}</T>
        <Input value={eraseText} onChangeText={setEraseText} placeholder={ar.eraseWord} accessibilityLabel={ar.eraseText} />
        <Btn title={ar.eraseAll} kind="alert" disabled={eraseText.trim() !== ar.eraseWord} onPress={async () => {
          await eraseState(storage);
          await account.logout();
          void syncReminder(false, '07:00');
          replace(createInitialState(Date.now()));
          setErase(false);
          router.replace('/');
        }} />
        <Btn title={ar.cancel} kind="ghost" onPress={() => setErase(false)} />
      </Sheet>
    </Screen>
  );
}
