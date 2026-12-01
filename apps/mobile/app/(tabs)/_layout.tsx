import { Stack } from 'expo-router';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { TabBar } from '../../src/ui/TabBar';

export default function TabsLayout() {
  const { state } = useApp();
  const c = useColors();
  if (!state.profile.onboarded) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: c.page } }} />
      <TabBar />
    </View>
  );
}
