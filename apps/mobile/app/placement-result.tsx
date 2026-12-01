import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { LEVELS, updateProfile } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Card, Mascot, Screen, T } from '../src/ui/kit';

export default function PlacementResult() {
  const { state, update } = useApp();
  const c = useColors();
  const [editing, setEditing] = useState(false);
  const { level, placementCorrect, placementTotal } = state.profile;
  return (
    <Screen foot={<Btn title={ar.continue} onPress={() => router.push('/join')} />}>
      <View style={{ height: 360, backgroundColor: c.hero, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
        <Mascot style={{ position: 'absolute', left: 30, bottom: -60, height: 320 }} />
        <View style={{ position: 'absolute', right: 24, top: 80, width: 190, gap: 8 }}>
          <T size={15} color={c.onHeroMuted}>{ar.resultLead}</T>
          <T en w={800} size={72} color={c.accent} style={{ textAlign: 'right', lineHeight: 80 }}>{level}</T>
          {placementTotal > 0 && <T size={14} color={c.onHeroMuted}>{ar.resultScore(placementCorrect, placementTotal)}</T>}
        </View>
      </View>
      <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>
        {editing && <T d w={600} size={14} center>{ar.pickLevel}</T>}
        <View style={{ direction: 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LEVELS.map((l) => {
            const on = l === level;
            return (
              <Pressable key={l} disabled={!editing} accessibilityRole={editing ? 'button' : undefined} accessibilityState={{ selected: on }} onPress={() => update((s) => updateProfile(s, { level: l }))}
                style={{ width: '31.5%', flexGrow: 1, borderRadius: 18, paddingVertical: 12, alignItems: 'center', backgroundColor: on ? c.accent : c.card, borderWidth: 1.5, borderColor: on ? c.accent : c.line }}>
                <T en w={800} size={20} center color={on ? c.onAccent : c.muted}>{l}</T>
                <T size={12} center color={on ? c.onAccent : c.muted}>{ar.levelNames[l]}</T>
              </Pressable>
            );
          })}
        </View>
        <Card radius={22} style={{ paddingVertical: 16, paddingHorizontal: 18, gap: 8 }}>
          <T d w={700}>{ar.focusTitle}</T>
          <T size={14} muted style={{ lineHeight: 24 }}>{ar.focusText[level]}</T>
        </Card>
        {!editing && (
          <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T size={13} muted center>
              {ar.resultWrong} <T size={13} w={600} color={c.link} style={{ textDecorationLine: 'underline' }}>{ar.changeLevel}</T>
            </T>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}
