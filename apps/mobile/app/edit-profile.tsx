import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import ar from '@itaalam/i18n';
import { editProfile, parseAge, PHOTO_MAX_CHARS } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Header, Input, Screen, T } from '../src/ui/kit';
import { Avatar } from '../src/ui/Avatar';
import { Icon } from '../src/ui/Icon';

/** Square 256 px JPEG as a data URI: small enough for the local state and the cloud backup. */
async function pickPhoto(): Promise<string | null | 'big'> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (r.canceled || !r.assets[0]) return null;
  const a = r.assets[0];
  const side = Math.min(a.width, a.height);
  const ctx = ImageManipulator.manipulate(a.uri);
  if (a.width !== a.height) ctx.crop({ originX: (a.width - side) / 2, originY: (a.height - side) / 2, width: side, height: side });
  ctx.resize({ width: 256, height: 256 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  const uri = `data:image/jpeg;base64,${out.base64 ?? ''}`;
  return uri.length > PHOTO_MAX_CHARS ? 'big' : uri;
}

export default function EditProfile() {
  const { state, update } = useApp();
  const c = useColors();
  const [name, setName] = useState(state.profile.name);
  const [age, setAge] = useState(state.profile.age === null ? '' : String(state.profile.age));
  const [photo, setPhoto] = useState(state.profile.photo);
  const [err, setErr] = useState<string | null>(null);
  const choose = async () => {
    setErr(null);
    try {
      const p = await pickPhoto();
      if (p === 'big') setErr(ar.photoTooBig);
      else if (p) setPhoto(p);
    } catch {
      setErr(ar.photoTooBig);
    }
  };
  const save = () => {
    const a = parseAge(age);
    if (a === 'invalid') return setErr(ar.ageInvalid);
    const r = editProfile(state, { name, age: a, photo });
    if (!r.ok) return setErr(r.error === 'name' ? ar.nameRequired : r.error === 'age' ? ar.ageInvalid : ar.photoTooBig);
    update(() => r.state);
    router.back();
  };
  return (
    <Screen foot={<Btn title={ar.save} onPress={save} />}>
      <Header title={ar.editProfile} onBack={() => router.back()} />
      <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 22 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={ar.changePhoto} onPress={() => void choose()}>
            <Avatar name={name || state.profile.name} photo={photo} size={112} />
            <View style={{ position: 'absolute', bottom: 0, left: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.page }}>
              <Icon name="pencil" size={16} color={c.onAccent} />
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable accessibilityRole="button" onPress={() => void choose()} style={{ minHeight: 44, justifyContent: 'center' }}>
              <T d w={600} size={14} color={c.link}>{ar.changePhoto}</T>
            </Pressable>
            {photo && (
              <Pressable accessibilityRole="button" onPress={() => setPhoto(null)} style={{ minHeight: 44, justifyContent: 'center' }}>
                <T d w={600} size={14} color={c.alert}>{ar.removePhoto}</T>
              </Pressable>
            )}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <T d w={600} size={14}>{ar.yourName}</T>
          <Input value={name} onChangeText={setName} placeholder={ar.namePlaceholder} maxLength={30} accessibilityLabel={ar.yourName} autoComplete="given-name" />
        </View>
        <View style={{ gap: 8 }}>
          <T d w={600} size={14}>{ar.age}</T>
          <Input en value={age} onChangeText={setAge} placeholder={ar.agePlaceholder} keyboardType="number-pad" maxLength={3} accessibilityLabel={ar.age} />
        </View>
        {err && <T size={14} color={c.alert} live>{err}</T>}
      </View>
    </Screen>
  );
}
