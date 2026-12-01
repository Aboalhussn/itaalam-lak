import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import ar from '@itaalam/i18n';
import { useApp } from '../src/lib/store';
import { useAccount } from '../src/lib/account';
import { useColors } from '../src/lib/theme';
import { Btn, Chip, E, LinkBtn, Mascot, Screen, T } from '../src/ui/kit';

export default function Main() {
  const { state } = useApp();
  const c = useColors();
  const { session } = useAccount();
  if (state.profile.onboarded) return <Redirect href="/path" />;
  return (
    <Screen
      pad={180}
      foot={
        <>
          <Btn title={ar.startPlacement} onPress={() => router.push('/placement')} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 8 }}>
            <LinkBtn size={13} title={ar.haveGroupCode} onPress={() => router.push({ pathname: '/join', params: { from: 'main' } })} />
            {session ? (
              <T size={13} muted center style={{ paddingVertical: 12 }}>{`${ar.signedInAs} \u2066${session.email}\u2069`}</T>
            ) : (
              <LinkBtn size={13} title={ar.haveAccount} onPress={() => router.push('/auth')} />
            )}
          </View>
        </>
      }
    >
      <View style={{ height: 560, backgroundColor: c.hero, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: c.accent, left: -70, top: 150, opacity: 0.95 }} />
        <View style={{ position: 'absolute', width: 420, height: 420, borderRadius: 210, borderWidth: 2, borderColor: c.heroRing, left: -130, top: 90 }} />
        <Mascot alt={ar.mascotAlt} style={{ position: 'absolute', left: 34, bottom: -20, height: 420 }} />
        <View style={{ position: 'absolute', right: 24, top: 96, width: 180, gap: 10 }}>
          <Chip tone="hero">
            <T en w={600} size={13} color={c.onHero}>{ar.goodMorningEn}</T>
          </Chip>
          <T d w={800} size={40} color={c.onHero} style={{ lineHeight: 50 }}>{ar.appName}</T>
          <T size={16} color={c.onHeroMuted} style={{ lineHeight: 27 }}>
            إنكليزي كل صباح، 15 دقيقة بس، من <E>A1</E> لحد <E>C2</E>
          </T>
        </View>
      </View>
      <View style={{ paddingTop: 28, paddingHorizontal: 24, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {ar.featureChips.map((x) => (
            <Chip key={x} small>{x}</Chip>
          ))}
        </View>
        <T size={14} muted>{ar.placementIntro}</T>
      </View>
    </Screen>
  );
}
