import { useCallback, useEffect, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { useNetworkState } from 'expo-network';
import ar from '@itaalam/i18n';
import { awardBadges, tierForDays, daysLeftInWeek, dayKey, fetchBoard, normalizeGroupCode, pendingSync, updateProfile, type BoardKind, type BoardRow } from '@itaalam/core';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { supabase, syncNow } from '../../src/lib/sync';
import { Btn, Card, Header, Input, Mascot, Screen, T } from '../../src/ui/kit';
import { Icon } from '../../src/ui/Icon';
import { StreakFlame } from '../../src/ui/StreakFlame';
import { Avatar } from '../../src/ui/Avatar';

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={{ paddingTop: 40, paddingHorizontal: 32, alignItems: 'center', gap: 14 }}>
      <View style={{ width: 220, height: 220, borderRadius: 110, backgroundColor: c.tint, overflow: 'hidden', alignItems: 'center' }}>
        <Mascot flip style={{ height: 340, marginTop: 18 }} />
      </View>
      <T d w={700} size={20} center>{title}</T>
      <T size={15} muted center>{text}</T>
      {children}
    </View>
  );
}

function JoinGroup() {
  const { update } = useApp();
  const c = useColors();
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  return (
    <View style={{ alignSelf: 'stretch', gap: 10 }}>
      <Input en value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="ITL-4821" maxLength={8} invalid={err} accessibilityLabel={ar.groupCodeLabel} style={{ textAlign: 'center' }} />
      {err && <T size={13} color={c.alert} center>{ar.codeInvalid}</T>}
      <Btn title={ar.joinGroup} onPress={() => { const g = normalizeGroupCode(code); if (!g) return setErr(true); update((s) => updateProfile(s, { groupCode: g })); }} />
    </View>
  );
}

export default function Leaderboard() {
  const { state, update } = useApp();
  const c = useColors();
  const net = useNetworkState();
  const online = net.isConnected !== false;
  const [tab, setTab] = useState<BoardKind>('week');
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [error, setError] = useState(false);
  const code = state.profile.groupCode;
  const load = useCallback(async () => {
    if (!supabase || !code || !online) return;
    setError(false);
    try {
      await syncNow(state, update);
      const r = await fetchBoard(tab, state, supabase, Date.now());
      setRows(r);
      const me = r.find((x) => x.me);
      if (tab === 'week' && me && r.length > 1) update((s) => awardBadges(s, Date.now(), me.rank).state);
    } catch {
      setError(true);
    }
  }, [code, tab, online]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setRows(null);
    void load();
  }, [load]);
  if (!supabase) return <Screen pad={110}><Header title={ar.leaderboard} /><Empty title={ar.notConnectedTitle} text={ar.notConnectedText} /></Screen>;
  if (!code) return <Screen pad={110}><Header title={ar.leaderboard} /><Empty title={ar.noGroupTitle} text={ar.noGroupText}><JoinGroup /></Empty></Screen>;
  const pending = pendingSync(state, Date.now());
  const unit = (r: BoardRow) => (tab === 'streak' ? ar.days(r.xp) : `${r.xp} XP`);
  const top = (rows ?? []).slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean) as BoardRow[];
  const podium = { 1: [100, c.accent, 56], 2: [70, c.podiumSilver, 48], 3: [50, c.podiumBronze, 48] } as const;
  return (
    <Screen pad={110}>
      <View style={{ backgroundColor: c.hero, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, paddingTop: 56, paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T d w={800} size={22} color={c.onHero} header>{ar.leaderboard}</T>
            <T size={13} color={c.onHeroMuted}>{rows ? ar.groupMembers('مجموعتك', rows.length) : ' '}</T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={ar.shareCode} onPress={() => void Share.share({ message: `${ar.appName}: ${code}` })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.heroOverlay }}>
            <Icon name="share" size={16} color={c.onHero} />
            <T en w={600} size={13} color={c.onHero}>{code}</T>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: c.heroOverlaySoft, borderRadius: 999, padding: 4 }} accessibilityRole="tablist">
          {(['week', 'all', 'streak'] as const).map((t) => (
            <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={{ flex: 1, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === t ? c.onHero : 'transparent' }}>
              <T d w={600} size={13} center color={tab === t ? c.hero : c.onHero}>{t === 'week' ? ar.thisWeek : t === 'all' ? ar.allTime : ar.streakTab}</T>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 6, minHeight: 170 }}>
          {order.map((r) => {
            const [h, col, size] = podium[r.rank as 1 | 2 | 3];
            return (
              <View key={r.deviceId} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.onHero, borderWidth: 3, borderColor: col, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {r.me && state.profile.photo ? <Avatar name={r.name} photo={state.profile.photo} size={size - 6} /> : <T d w={700} size={18} center color={c.onAccent}>{r.name.charAt(0)}</T>}
                </View>
                <T w={600} size={14} center color={c.onHero}>{r.me ? ar.you : r.name}</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {tab === 'streak' && <StreakFlame tier={tierForDays(r.xp)} size={16} />}
                  <T en={tab !== 'streak'} size={12} center color={c.onHeroMuted}>{unit(r)}</T>
                </View>
                <View style={{ alignSelf: 'stretch', height: h, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: col, alignItems: 'center', paddingTop: 8 }}>
                  <T en w={800} size={20} center color={c.onAccent}>{String(r.rank)}</T>
                </View>
              </View>
            );
          })}
        </View>
      </View>
      <View style={{ paddingTop: 16, paddingHorizontal: 20, gap: 10 }}>
        {!online && <View style={{ backgroundColor: c.warnBg, borderRadius: 18, padding: 12 }}><T size={13} color={c.warn}>{ar.lbOffline}</T></View>}
        {!!pending?.pending && <T size={12} muted>{ar.pendingSync(pending.pending)}</T>}
        {error && <View style={{ gap: 10 }}><T center color={c.alert}>{ar.lbError}</T><Btn title={ar.retry} onPress={() => void load()} /></View>}
        {tab === 'week' && <T size={13} muted>{ar.daysLeft(daysLeftInWeek(dayKey(Date.now())))}</T>}
        {tab === 'streak' && <T size={13} muted>{ar.streakBoardHint}</T>}
        {(rows ?? []).slice(3).map((r) => (
          <Card key={r.deviceId} radius={18} style={{ paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, ...(r.me ? { borderColor: c.accent, backgroundColor: c.warnBg } : {}) }}>
            <T en w={800} muted style={{ width: 22 }}>{String(r.rank)}</T>
            <Avatar name={r.name} photo={r.me ? state.profile.photo : null} size={40} bg={c.field} fg={c.text} />
            <T w={600} style={{ flex: 1 }}>{r.me ? `${r.name} (${ar.you})` : r.name}</T>
            {tab === 'streak' && <StreakFlame tier={tierForDays(r.xp)} size={22} label={ar.days(r.xp)} />}
            <T en={tab !== 'streak'} w={700}>{unit(r)}</T>
          </Card>
        ))}
        <T size={12} muted>{ar.lbPrivacy}</T>
      </View>
    </Screen>
  );
}
