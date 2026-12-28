// 3D replay: your latest clip as a figure you can turn. Drag sideways to rotate; Play steps through the clip.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { api } from '../lib/api';
import { BONES, HEAD, project, segment, type P3 } from '../lib/replay3d';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { colors, fonts, radius, spacing, tabularNums, v7 } from '../constants/theme';

// A cricket ground behind the figure: sky, striped outfield, the square, a pitch with creases and stumps. Never an empty void.
function Ground({ size, yaw }: { size: number; yaw: number }) {
  const horizon = size * 0.42;
  const turn = Math.sin(yaw) * size * 0.08;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }}>
      <View style={{ position: 'absolute', left: 0, top: horizon, width: size, height: size - horizon, backgroundColor: '#1F4A2E' }} />
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={{ position: 'absolute', left: 0, top: horizon + ((size - horizon) / 5) * i, width: size, height: (size - horizon) / 10, backgroundColor: 'rgba(255,255,255,0.06)' }} />
      ))}
      <View style={{ position: 'absolute', left: size * 0.5 - size * 0.09 + turn, top: horizon, width: size * 0.18, height: size - horizon, backgroundColor: '#C9B27C', opacity: 0.9 }} />
      <View style={{ position: 'absolute', left: size * 0.5 - size * 0.12 + turn, top: size * 0.8, width: size * 0.24, height: 2, backgroundColor: '#fff' }} />
      <View style={{ position: 'absolute', left: size * 0.5 - size * 0.12 + turn, top: horizon + 4, width: size * 0.24, height: 2, backgroundColor: '#fff' }} />
      {[-1, 0, 1].map((i) => (
        <View key={i} style={{ position: 'absolute', left: size * 0.5 - 1 + i * 5 + turn, top: horizon - size * 0.06, width: 2, height: size * 0.06, backgroundColor: '#F0E2BE' }} />
      ))}
      <View style={{ position: 'absolute', left: size * 0.08 - turn, top: horizon - size * 0.1, width: size * 0.22, height: size * 0.1, backgroundColor: '#8B6B4A', borderTopLeftRadius: 6, borderTopRightRadius: 6 }} />
    </View>
  );
}

type Replay = { empty: boolean; keypoints?: P3[][] };
const SIZE = 320;

export default function ReplayScreen() {
  const [data, setData] = useState<Replay | null>(null);
  const [error, setError] = useState('');
  const [yaw, setYaw] = useState(0.5);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const start = useRef(0.5);

  const load = useCallback(async () => {
    try { setData(await api<Replay>('/api/home/replay')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your replay.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const count = data?.keypoints?.length ?? 0;
  useEffect(() => {
    if (!playing || !count) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % count), 160);
    return () => clearInterval(t);
  }, [playing, count]);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { start.current = yawRef.current; },
    onPanResponderMove: (_e, g) => setYaw(start.current + g.dx / 90),
  }), []);
  const yawRef = useRef(yaw); yawRef.current = yaw;

  const pts = data?.keypoints ? project(data.keypoints[Math.min(frame, count - 1)], yaw) : null;
  const scale = SIZE * 0.95;
  const at = (v: number) => SIZE / 2 + v;

  return (
    <Screen title="3D replay" intro="Drag to turn the figure. Play to step through your clip." onRefresh={load}>
      {!data && !error && <ActivityIndicator size="large" color={colors.white} />}
      {!!error && <Text style={fonts.small} accessibilityRole="alert">{error}</Text>}
      {data?.empty && <GlowCard tint="#C6FF1A"><Text style={fonts.title}>No replay yet</Text><Text style={[fonts.small, { marginTop: 4 }]}>Film a new clip to get a replay you can turn. Clips filmed before this update do not have one.</Text></GlowCard>}
      {pts && (
        <>
          <View {...pan.panHandlers} accessibilityLabel="3D figure. Drag sideways to turn it." style={{ width: SIZE, height: SIZE, alignSelf: 'center', backgroundColor: '#18222B', borderWidth: 1, borderColor: v7.rule, borderRadius: radius.md, overflow: 'hidden' }}>
            <Ground size={SIZE} yaw={yaw} />
            {BONES.map(([a, b], i) => {
              const s = segment(pts[a], pts[b], scale);
              return <View key={i} style={{ position: 'absolute', left: at(s.cx) - s.length / 2, top: at(s.cy) + SIZE * 0.05 - 1.5, width: s.length, height: 3, borderRadius: 2, backgroundColor: '#C6FF1A', transform: [{ rotate: `${s.angle}rad` }] }} />;
            })}
            <View style={{ position: 'absolute', left: at(pts[HEAD].x * scale) - 9, top: at(pts[HEAD].y * scale) + SIZE * 0.05 - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: v7.ivory }} />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' }}>
            <Pressable onPress={() => setPlaying((p) => !p)} accessibilityRole="button" style={{ backgroundColor: '#C6FF1A', borderRadius: radius.md, paddingHorizontal: 24, minHeight: 48, justifyContent: 'center' }}>
              <Text style={{ fontWeight: '800', color: '#0A1024' }}>{playing ? 'Pause' : 'Play'}</Text>
            </Pressable>
            <Pressable onPress={() => { setPlaying(false); setFrame(0); setYaw(0.5); }} accessibilityRole="button" style={{ borderRadius: radius.md, paddingHorizontal: 24, minHeight: 48, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.72)' }}>
              <Text style={{ fontWeight: '700', color: colors.white }}>Reset</Text>
            </Pressable>
          </View>
          <Text style={[fonts.small, tabularNums, { textAlign: 'center' }]}>Frame {Math.min(frame, count - 1) + 1} of {count}</Text>
        </>
      )}
    </Screen>
  );
}
