import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { AuthError } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { useAccount } from '../src/lib/account';
import { Btn, Card, Header, IconBtn, Input, LinkBtn, Mascot, Screen, T } from '../src/ui/kit';

type Mode = 'login' | 'signup' | 'forgot';

export default function Auth() {
  const { state } = useApp();
  const account = useAccount();
  const c = useColors();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // Finished onboarding → Home; a brand-new learner → straight to the placement test.
  const go = (onboarded: boolean) => router.replace(onboarded ? '/path' : '/placement');
  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
  };
  const submit = async () => {
    setBusy(true); setError(null); setInfo(null);
    try {
      if (mode === 'login') go(await account.login(email, password));
      else if (mode === 'signup') {
        if ((await account.register(name, email, password)) === 'confirm') { setInfo(ar.confirmEmail); setMode('login'); } else go(state.profile.onboarded);
      } else { await account.resetPassword(email); setInfo(ar.resetSent); }
    } catch (e) {
      setError(ar.authErrors[e instanceof AuthError ? e.code : 'unknown'] ?? ar.authErrors.unknown!);
    } finally { setBusy(false); }
  };
  if (!account.available)
    return <Screen><Header title={ar.account} onBack={back} /><View style={{ padding: 32 }}><T muted center>{ar.accountNotConnected}</T></View></Screen>;
  const title = mode === 'signup' ? ar.createAccount : mode === 'forgot' ? ar.forgot : ar.welcomeBack;
  const sub = mode === 'signup' ? ar.createAccountSub : mode === 'forgot' ? ar.forgotSub : ar.welcomeBackSub;
  return (
    <Screen
      pad={190}
      foot={
        <>
          <Btn title={busy ? ar.loading : mode === 'login' ? ar.loginBtn : mode === 'signup' ? ar.signupBtn : ar.sendReset} disabled={busy || !email || (mode !== 'forgot' && !password)} onPress={() => void submit()} />
          {mode === 'forgot' ? (
            <Btn title={ar.login} kind="ghost" onPress={() => switchMode('login')} />
          ) : !state.profile.onboarded ? (
            <Btn title={ar.orContinue} kind="ghost" onPress={() => router.replace('/placement')} />
          ) : null}
        </>
      }
    >
      <View style={{ height: 280, backgroundColor: c.hero, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: c.accent, left: -50, top: 90 }} />
        <Mascot style={{ position: 'absolute', left: 26, bottom: -70, height: 300 }} />
        <IconBtn icon="back" kind="hero" label={ar.back} onPress={back} style={{ position: 'absolute', right: 20, top: 52 }} />
        <View style={{ position: 'absolute', right: 24, top: 116, width: 190, gap: 8 }}>
          <T d w={800} size={26} color={c.onHero} header style={{ lineHeight: 34 }}>{title}</T>
          <T size={14} color={c.onHeroMuted}>{sub}</T>
        </View>
      </View>
      <View style={{ paddingTop: 20, paddingHorizontal: 20, gap: 16 }}>
        {mode !== 'forgot' && (
          <Card radius={999} style={{ flexDirection: 'row', padding: 4 }}>
            {(['login', 'signup'] as const).map((m) => (
              <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} onPress={() => switchMode(m)}
                style={{ flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m ? c.primary : 'transparent' }}>
                <T d w={600} size={13} center color={mode === m ? c.onPrimary : c.text}>{m === 'login' ? ar.login : ar.signup}</T>
              </Pressable>
            ))}
          </Card>
        )}
        {mode === 'signup' && (
          <View style={{ gap: 8 }}><T d w={600} size={14}>{ar.yourName}</T><Input value={name} onChangeText={setName} maxLength={30} placeholder={ar.namePlaceholder} accessibilityLabel={ar.yourName} /></View>
        )}
        <View style={{ gap: 8 }}>
          <T d w={600} size={14}>{ar.email}</T>
          <Input en value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="name@example.com" accessibilityLabel={ar.email} />
        </View>
        {mode !== 'forgot' && (
          <View style={{ gap: 8 }}>
            <T d w={600} size={14}>{ar.password}</T>
            <View>
              <Input en value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} accessibilityLabel={ar.password} style={{ paddingLeft: 52 }} />
              <IconBtn icon={show ? 'eyeOff' : 'eye'} kind="tint" label={ar.showPassword} onPress={() => setShow(!show)} style={{ position: 'absolute', left: 6, top: 6 }} />
            </View>
            {mode === 'signup' && <T size={12} muted>{ar.passwordHint}</T>}
          </View>
        )}
        {mode === 'login' && (
          <View style={{ alignItems: 'flex-end' }}>
            <LinkBtn title={ar.forgot} onPress={() => switchMode('forgot')} />
          </View>
        )}
        {error && <View style={{ backgroundColor: c.alertBg, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}><T size={13} color={c.alert} live>{error}</T></View>}
        {info && <View style={{ backgroundColor: c.successBg, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}><T size={14} color={c.success} live>{info}</T></View>}
      </View>
    </Screen>
  );
}
