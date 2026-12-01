import { Image, View } from 'react-native';
import { useColors } from '../lib/theme';
import { T } from './kit';

/** The learner's photo, or the first letter of the name on a coloured circle. */
export function Avatar({ name, photo, size = 56, bg, fg }: { name: string; photo?: string | null; size?: number; bg?: string; fg?: string }) {
  const c = useColors();
  if (photo) return <Image source={{ uri: photo }} accessibilityIgnoresInvertColors style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.field }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? c.primary, alignItems: 'center', justifyContent: 'center' }}>
      <T d w={800} size={Math.round(size * 0.4)} color={fg ?? c.onPrimary} center>{name.trim().charAt(0)}</T>
    </View>
  );
}
