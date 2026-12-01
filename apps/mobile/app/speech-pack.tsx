import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { downloadOfflinePack, offlineRecognitionStatus, type OfflineStatus } from '../src/lib/speech';
import { Btn, Header, Screen, T } from '../src/ui/kit';
import { Icon } from '../src/ui/Icon';

const STEPS = [
  'افتح إعدادات التلفون ← النظام ← اللغات والإدخال.',
  'اختار «التعرّف على الكلام بدون نت» (On-device speech recognition).',
  'نزّل حزمة English (US) أو English (UK) حسب لهجة الصوت بالإعدادات.',
  'ارجع للتطبيق وجرّب النطق، يشتغل بدون نت.',
];

/** Explains how to get the offline English speech pack (Android). */
export default function SpeechPack() {
  const { state } = useApp();
  const c = useColors();
  const [status, setStatus] = useState<OfflineStatus>('unknown');
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    void offlineRecognitionStatus(state.settings.accent).then(setStatus);
  }, [state.settings.accent]);
  const download = async () => {
    try {
      const r = await downloadOfflinePack(state.settings.accent);
      setMsg(r.status === 'download_success' ? 'تنزّلت الحزمة' : r.status === 'download_scheduled' ? 'التنزيل راح يكمل لما يتصل الواي فاي' : 'كمّل التنزيل من النافذة');
      setStatus(await offlineRecognitionStatus(state.settings.accent));
    } catch {
      setMsg(null);
      if (Platform.OS === 'android') void Linking.sendIntent('android.settings.INPUT_METHOD_SETTINGS').catch(() => Linking.openSettings());
    }
  };
  return (
    <Screen pad={180} foot={<>
      <Btn title={ar.offlinePack} icon="download" onPress={() => void download()} disabled={status === 'ready'} />
      <Btn title={ar.back} kind="ghost" onPress={() => router.back()} />
    </>}>
      <Header title={ar.offlinePack} onBack={() => router.back()} />
      <View style={{ paddingTop: 40, paddingHorizontal: 28, alignItems: 'center', gap: 14 }}>
        <View style={{ width: 96, height: 96, borderRadius: 32, backgroundColor: status === 'ready' ? c.successBg : c.warnBg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={status === 'ready' ? 'check' : 'mic'} size={44} color={status === 'ready' ? c.success : c.warn} />
        </View>
        <T d w={700} size={20} center>{status === 'ready' ? 'حزمة الإنكليزي جاهزة' : 'النطق بدون نت'}</T>
        <T size={15} muted center>تصحيح النطق يشتغل على تلفونك بدون نت إذا نزّلت حزمة الإنكليزي مرة وحدة.</T>
        <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
          {STEPS.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}>
                <T en w={700} size={13} color={c.link} center>{String(i + 1)}</T>
              </View>
              <T size={14} style={{ flex: 1 }}>{s}</T>
            </View>
          ))}
        </View>
        {msg && <T size={14} center color={c.success}>{msg}</T>}
      </View>
    </Screen>
  );
}
