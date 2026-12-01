import { useEffect, useState } from 'react';
import { View } from 'react-native';
import ar from '@itaalam/i18n';
import { Btn, Sheet, T, Toggle } from './kit';

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = [0, 15, 30, 45];

function split(hhmm: string) {
  const [h = 7, m = 0] = hhmm.split(':').map(Number);
  return { h12: h % 12 === 0 ? 12 : h % 12, m: MINUTES.includes(m) ? m : 0, pm: h >= 12 };
}

/** Any reminder time: hour, minutes and صباحاً / مساءً. */
export function TimePicker({ visible, value, onClose, onPick }: { visible: boolean; value: string; onClose: () => void; onPick: (hhmm: string) => void }) {
  const [v, setV] = useState(split(value));
  useEffect(() => {
    if (visible) setV(split(value));
  }, [visible, value]);
  const save = () => {
    const h = (v.h12 % 12) + (v.pm ? 12 : 0);
    onPick(`${String(h).padStart(2, '0')}:${String(v.m).padStart(2, '0')}`);
    onClose();
  };
  return (
    <Sheet visible={visible} label={ar.reminderTimeRow} onClose={onClose}>
      <T d w={700} size={20}>{ar.reminderTimeRow}</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Toggle label={ar.morning} on={!v.pm} onPress={() => setV({ ...v, pm: false })} /></View>
        <View style={{ flex: 1 }}><Toggle label={ar.evening} on={v.pm} onPress={() => setV({ ...v, pm: true })} /></View>
      </View>
      <T d w={600} size={14}>{ar.hour}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {HOURS.map((h) => <Toggle key={h} en label={String(h)} on={v.h12 === h} onPress={() => setV({ ...v, h12: h })} />)}
      </View>
      <T d w={600} size={14}>{ar.minute}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MINUTES.map((m) => <Toggle key={m} en label={`:${String(m).padStart(2, '0')}`} on={v.m === m} onPress={() => setV({ ...v, m })} />)}
      </View>
      <Btn title={ar.save} onPress={save} />
    </Sheet>
  );
}
