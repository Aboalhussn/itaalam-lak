import { useEffect, useRef } from 'react';
import { I18nManager } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as ScreenOrientation from 'expo-screen-orientation';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Alexandria_400Regular, Alexandria_600SemiBold, Alexandria_700Bold, Alexandria_800ExtraBold } from '@expo-google-fonts/alexandria';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { AppProvider, useApp } from '../src/lib/store';
import { syncNow } from '../src/lib/sync';
import { AccountProvider } from '../src/lib/account';
import { installCrashRecorder, showLastCrash } from '../src/lib/crash';
import { ScrollView, Text, useColorScheme, Pressable } from 'react-native';
import { palettes } from '@itaalam/theme';
import ar from '@itaalam/i18n';
import { cancelIconSync, registerIconTask, scheduleIconSync, scheduleSunsetWarning } from '../src/lib/appIcon';
import { recordAppOpen } from '@itaalam/core';
import { AppState as RNAppState } from 'react-native';
import { useColors, useScheme } from '../src/lib/theme';
import { Loading } from '../src/ui/kit';

// Arabic UI is always RTL; `left`/`right` stay physical so the designs' positions map 1:1.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);
I18nManager.swapLeftAndRightInRTL(false);
void SplashScreen.preventAutoHideAsync();
installCrashRecorder();

/** Render errors show this screen (with the message to screenshot) instead of closing the app. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  const c = palettes[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 28, paddingTop: 80, gap: 16, backgroundColor: c.page }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: c.text, textAlign: 'right' }}>{ar.errorTitle}</Text>
      <Text style={{ fontSize: 15, color: c.muted, textAlign: 'right' }}>{ar.crashText}</Text>
      <Text selectable style={{ fontSize: 12, color: c.alert, backgroundColor: c.alertBg, padding: 12, borderRadius: 12, writingDirection: 'ltr', textAlign: 'left' }}>
        {`${error.name}: ${error.message}\n${(error.stack ?? '').split('\n').slice(0, 8).join('\n')}`}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()} style={{ height: 56, borderRadius: 999, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.onPrimary, fontSize: 16, fontWeight: '700' }}>{ar.retry}</Text>
      </Pressable>
    </ScrollView>
  );
}

function Shell() {
  const c = useColors();
  const { state, update } = useApp();
  // Push queued leaderboard XP after progress changes and whenever the app comes to the foreground.
  // App icon + sunset warning: only when the app goes to the background (switching the icon restarts the activity).
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    void registerIconTask().catch(() => {});
    void showLastCrash();
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'background') scheduleIconSync(() => stateRef.current);
      else if (st === 'active') cancelIconSync();
    });
    return () => sub.remove();
  }, []);
  // A finished lesson moves the sunset warning to tomorrow evening (the icon goes back to sunrise on the next background).
  useEffect(() => {
    void scheduleSunsetWarning(state).catch(() => {});
  }, [state.progress.lessonDays.length, state.profile.reminderOn]); // eslint-disable-line react-hooks/exhaustive-deps
  // Count today's open for the friends' streak board.
  useEffect(() => {
    update((s) => recordAppOpen(s, Date.now()));
    const sub = RNAppState.addEventListener('change', (st) => st === 'active' && update((s) => recordAppOpen(s, Date.now())));
    return () => sub.remove();
  }, [update, state.profile.onboarded]);
  useEffect(() => {
    void syncNow(state, update);
    const sub = RNAppState.addEventListener('change', (st) => st === 'active' && void syncNow(state, update));
    return () => sub.remove();
  }, [state.progress.xp, state.profile.groupCode, state.progress.openStreak.lastDay]); // eslint-disable-line react-hooks/exhaustive-deps
  const scheme = useScheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page }, animation: 'slide_from_left' }} />
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Alexandria_400Regular,
    Alexandria_600SemiBold,
    Alexandria_700Bold,
    Alexandria_800ExtraBold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });
  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);
  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <AppProvider fallback={null}>
        <AccountProvider>
          <Shell />
        </AccountProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
