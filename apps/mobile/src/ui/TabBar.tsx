import { Pressable, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ar from '@itaalam/i18n';
import { useColors } from '../lib/theme';
import { Icon, type IconName } from './Icon';
import { T } from './kit';

const TABS: { href: '/home' | '/stories' | '/notebook' | '/leaderboard' | '/profile'; key: keyof typeof ar.nav; icon: IconName }[] = [
  { href: '/home', key: 'home', icon: 'home' },
  { href: '/stories', key: 'stories', icon: 'book' },
  { href: '/notebook', key: 'notebook', icon: 'notebook' },
  { href: '/leaderboard', key: 'leaderboard', icon: 'trophy' },
  { href: '/profile', key: 'profile', icon: 'user' },
];

/** Floating pill tab bar from the designs. */
export function TabBar() {
  const c = useColors();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={ar.navLabel}
      style={{ position: 'absolute', left: 16, right: 16, bottom: 16 + insets.bottom * 0.5, height: 72, borderRadius: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: c.card, borderWidth: 1.5, borderColor: c.line, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 8 }}
    >
      {TABS.map((t) => {
        const on = path.startsWith(t.href);
        return (
          <Pressable
            key={t.href}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={ar.nav[t.key]}
            onPress={() => !on && router.replace(t.href)}
            style={({ pressed }) => ({ width: 64, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed && !on ? 0.6 : 1 })}
          >
            {/* Soft pill + accent dot instead of a solid block: easier on the eye on small screens. */}
            <View style={{ width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.tint : 'transparent' }}>
              <Icon name={t.icon} size={21} stroke={on ? 2.4 : 2} color={on ? c.link : c.muted} />
            </View>
            <T d w={on ? 700 : 600} size={11} center color={on ? c.link : c.muted} style={{ lineHeight: 15 }}>{ar.nav[t.key]}</T>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: on ? c.accent : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );
}
