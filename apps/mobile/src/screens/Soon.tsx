import { View } from 'react-native';
import ar from '@itaalam/i18n';
import { useColors } from '../lib/theme';
import { Header, Mascot, Screen, T } from '../ui/kit';

export default function Soon({ title }: { title: string }) {
  const c = useColors();
  return (
    <Screen>
      <Header title={title} />
      <View style={{ paddingTop: 40, paddingHorizontal: 32, alignItems: 'center', gap: 14 }}>
        <View style={{ width: 220, height: 220, borderRadius: 110, backgroundColor: c.tint, overflow: 'hidden', alignItems: 'center' }}>
          <Mascot flip style={{ height: 340, marginTop: 18 }} />
        </View>
        <T d w={700} size={20} center>قريباً</T>
        <T muted center>{ar.appName}</T>
      </View>
    </Screen>
  );
}
