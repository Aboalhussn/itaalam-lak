import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useNetworkState } from 'expo-network';
import ar from '@itaalam/i18n';
import { LEVELS, OfflineError, RateLimitError, RateLimiter, XP, addXp, applyFix, checkWriting, dayKey, makeRng, usesWord, writingPrompt, type WritingIssue } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Card, Header, Input, Screen, T, TopBar, bidi } from '../src/ui/kit';
import { Icon } from '../src/ui/Icon';

const limiter = new RateLimiter(20, 60_000);

export function Offline({ onRetry }: { onRetry: () => void }) {
  const c = useColors();
  return (
    <Screen pad={180} foot={<><Btn title={ar.tryAgain} onPress={onRetry} /><Btn title={ar.continueWithoutWriting} kind="ghost" onPress={() => router.replace('/home')} /></>}>
      <Header title={ar.writeSentence} onBack={() => router.back()} />
      <View style={{ paddingTop: 70, paddingHorizontal: 32, alignItems: 'center', gap: 14 }}>
        <View style={{ width: 96, height: 96, borderRadius: 32, backgroundColor: c.warnBg, alignItems: 'center', justifyContent: 'center' }}><Icon name="wifiOff" size={44} color={c.warn} /></View>
        <T d w={700} size={20} center>{ar.noNet}</T>
        <T size={15} muted center>{ar.noNetText}</T>
      </View>
    </Screen>
  );
}

export default function Writing() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  const net = useNetworkState();
  const [forced, setForced] = useState(false);
  const today = dayKey(Date.now());
  const prompt = useMemo(() => {
    const lvl = LEVELS.indexOf(state.profile.level);
    const learned = new Set(state.progress.learnedWordIds);
    return writingPrompt(catalog.words.filter((w) => learned.has(w.id) || LEVELS.indexOf(w.level) <= lvl), makeRng(`${state.profile.deviceId}:write:${today}`));
  }, [catalog.words, state.profile.level, state.profile.deviceId, state.progress.learnedWordIds, today]);
  const [text, setText] = useState('');
  const [issues, setIssues] = useState<WritingIssue[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [limited, setLimited] = useState(false);
  const awarded = useRef(false);
  const run = async (t: string) => {
    if (!t.trim()) return setIssues(null);
    setChecking(true); setLimited(false);
    try { setIssues(await checkWriting(t, { language: state.settings.accent, limiter })); }
    catch (e) { if (e instanceof OfflineError) setForced(true); else if (e instanceof RateLimitError) setLimited(true); }
    finally { setChecking(false); }
  };
  useEffect(() => {
    if (!text.trim()) { setIssues(null); return; }
    const t = setTimeout(() => void run(text), 1200);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  if (net.isConnected === false || forced) return <Offline onRetry={() => { setForced(false); if (text) void run(text); }} />;
  const used = usesWord(text, prompt.word);
  const errors = issues?.filter((x) => x.severity === 'error') ?? [];
  const next = () => {
    if (!awarded.current && used && text.trim().split(/\s+/).length >= 3) {
      awarded.current = true;
      update((s) => ({ ...s, progress: addXp(s.progress, XP.writing, dayKey(Date.now())) }));
    }
    router.replace('/home');
  };
  return (
    <Screen foot={<Btn title={ar.next} onPress={next} />}>
      <TopBar progress={issues ? (errors.length ? 0.66 : 1) : text ? 0.33 : 0} label={ar.writing} />
      <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>
        <T d w={700} size={20}>{ar.writingTitle}</T>
        <T size={15}>{ar.useWord} <T en w={700} color={c.warn} style={{ backgroundColor: c.warnBg }}>{` ${prompt.word} `}</T></T>
        <Input en multiline value={text} onChangeText={setText} placeholder={ar.writingPlaceholder} accessibilityLabel={ar.writingTitle} autoCorrect={false} maxLength={400} style={{ borderRadius: 22, fontSize: 18 }} />
        {(checking || limited || issues) && (
          <Card radius={22} style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 12 }}>
            {checking && <T size={13} muted>{ar.checking}</T>}
            {limited && <T size={13} color={c.warn}>{ar.rateLimited}</T>}
            {!checking && issues?.map((x, k) => (
              <View key={`${x.offset}-${k}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.severity === 'error' ? c.alert : c.warn, marginTop: 8 }} />
                <View style={{ flex: 1 }}>
                  <T en size={16} style={{ textAlign: 'right' }}>
                    <T en size={16} color={c.alert} style={{ textDecorationLine: 'line-through' }}>{x.original}</T>
                    {x.replacement !== null ? <T en size={16}>{' → '}<T en w={700} size={16} color={c.success}>{x.replacement}</T></T> : null}
                  </T>
                  <T size={13} muted>{bidi(x.hintAr)}</T>
                </View>
                {x.replacement !== null && (
                  <Pressable accessibilityRole="button" onPress={() => setText(applyFix(text, x))} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.successBg, justifyContent: 'center' }}>
                    <T d w={600} size={13} color={c.success}>{ar.fixIt}</T>
                  </Pressable>
                )}
              </View>
            ))}
            {!checking && issues && (
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: used ? c.success : c.warn, marginTop: 8 }} />
                <T size={13} muted style={{ flex: 1 }}>{used ? (issues.length ? `استخدمت ⁦${prompt.word}⁩ صح` : ar.noErrors) : bidi(ar.missingWord(prompt.word))}</T>
              </View>
            )}
          </Card>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="wifiOff" size={14} color={c.muted} />
          <T size={12} muted>{bidi(ar.needsNet)}</T>
        </View>
      </View>
    </Screen>
  );
}
