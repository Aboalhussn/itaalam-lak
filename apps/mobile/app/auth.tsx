import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { AuthError } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { useAccount } from '../src/lib/account';
import { Btn, Card, Header, IconBtn, Input, LinkBtn, Mascot, Screen, T } from '../src/ui/kit';

export default function Auth() {
  const { state } = useApp();
  const account = useAccount();
  const c = useColors();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const done = () => router.replace(state.profile.onboarded ? '/home' : '/');
  const submit = async () => {
    setBusy(true); setError(null); setInfo(null);
    try {
      if (mode === 'login') { await account.login(email, password); done(); }
      else if (mode === 'signup') {
        if ((await account.register(name, email, password)) === 'confirm') { setInfo(ar.confirmEmail); setMode('login'); } else done();
      } else { await account.resetPassword(email); setInfo(ar.resetSent); }
    } catch (e) {
      setError(ar.authErrors[e instanceof AuthError ? e.code : 'unknown'] ?? ar.authErrors.unknown!);
    } finally { setBusy(false); }
  };
  if (!account.available)
    return <Screen><Header title={ar.account} onBack={back} /><View style={{ padding: 32 }}><T muted center>{ar.accountNotConnected}</T></View></Screen>;
  return (
    <Screen pad={180} foot={<Btn title={busy ? ar.loading : mode === 'login' ? ar.loginBtn : mode === 'signup' ? ar.signupBtn : ar.sendReset} disabled={busy || !email || (mode !== 'forgot' && !password)} onPress={() => void submit()} />}>
      <Header title={mode === 'signup' ? ar.signup : mode === 'forgot' ? ar.forgot : ar.login} onBack={back} />
      <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.tint, overflow: 'hidden', alignItems: 'center' }}>
            <Mascot flip style={{ height: 140, marginTop: 8 }} />
          </View>
          <T size={14} muted style={{ flex: 1 }}>{ar.accountWhy}</T>
        </View>
        {mode !== 'forgot' && (
          <Card radius={999} style={{ flexDirection: 'row', padding: 4 }}>
            {(['login', 'signup'] as const).map((m) => (
              <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} onPress={() => { setMode(m); setError(null); }}
                style={{ flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m ? c.primary : 'transparent' }}>
                <T d w={600} size={13} center color={mode === m ? c.onPrimary : c.text}>{m === 'login' ? ar.login : ar.signup}</T>
              </Pressable>
            ))}
          </Card>
        )}
        {mode === 'signup' && <View style={{ gap: 8 }}><T d w={600} size={14}>{ar.yourName}</T><Input value={name} onChangeText={setName} maxLength={30} accessibilityLabel={ar.yourName} /></View>}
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
            {mode === 'signup' && <T size={13} muted>{ar.passwordHint}</T>}
          </View>
        )}
        {error && <T size={13} color={c.alert} live>{error}</T>}
        {info && <View style={{ backgroundColor: c.successBg, borderRadius: 18, padding: 14 }}><T size={14} color={c.success} live>{info}</T></View>}
        {mode === 'login' && <LinkBtn title={ar.forgot} onPress={() => setMode('forgot')} />}
        {mode === 'forgot' && <LinkBtn title={ar.login} onPress={() => setMode('login')} />}
      </View>
    </Screen>
  );
}
