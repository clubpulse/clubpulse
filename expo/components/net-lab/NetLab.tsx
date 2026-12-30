import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ActivityIndicator } from '../LogoLoader';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { api, ApiError } from '../../lib/api';
import { useUploadConsent } from './UploadConsentSheet';
import {
  CAMERA_LABEL, OVER_LABEL, uploadNetLabClip,
  type CameraEnd, type Hand, type NetLabBall, type NetLabSession, type OverChoice, type RunValue, type SessionSummary,
} from '../../lib/net-lab';
import { PitchMap, WagonWheel } from './Diagrams';
import { LowerThird } from './LowerThird';
import { ReplayButton, ReplaySheet } from './ReplaySheet';
import { colors, fonts, pillarDisplay, radius, spacing, v7 } from '../../constants/theme';

type Step = 'setup' | 'record' | 'review';
const RUNS: RunValue[] = [0, 1, 2, 3, 4, 6];

export function NetLab() {
  const [step, setStep] = useState<Step>('setup');
  const [overs, setOvers] = useState<OverChoice>('1');
  const [hand, setHand] = useState<Hand>('RHB');
  const [cameraEnd, setCameraEnd] = useState<CameraEnd>('bowler');
  const [past, setPast] = useState<SessionSummary[]>([]);
  const [session, setSession] = useState<NetLabSession | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [armed, setArmed] = useState<'session' | 'ball' | null>(null);
  const [kept, setKept] = useState(false);
  const [replayId, setReplayId] = useState<string | null>(null);
  // Nothing is filmed, chosen or uploaded until the safeguarding consent is recorded on the server
  const consent = useUploadConsent('netlab');

  const loadPast = useCallback(async () => {
    const data = await api<{ sessions: SessionSummary[] }>('/api/net-lab/sessions');
    setPast(data.sessions);
  }, []);

  const openSession = useCallback(async (id: string, next?: Step) => {
    const data = await api<{ session: NetLabSession }>(`/api/net-lab/sessions/${id}`);
    setSession(data.session);
    setSelected((current) => current && data.session.balls.some((ball) => ball.id === current) ? current : data.session.balls[data.session.balls.length - 1]?.id ?? null);
    setStep((current) => {
      if (next) return next;
      if (current === 'setup') return data.session.balls.length === 0 ? 'record' : 'review';
      return current;
    });
    setError(null);
  }, []);

  useEffect(() => {
    loadPast().catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not load Net Lab.'));
  }, [loadPast]);

  useEffect(() => {
    if (!session?.balls.some((ball) => ball.state === 'processing')) return;
    const timer = setTimeout(() => { openSession(session.id).catch(() => null); }, 4000);
    return () => clearTimeout(timer);
  }, [session, openSession]);

  const start = async () => {
    setBusy('Starting');
    setError(null);
    try {
      const data = await api<{ session: NetLabSession }>('/api/net-lab/sessions', { method: 'POST', body: { overs, handedness: hand, cameraEnd }, headers: consent.headers() });
      setSession(data.session);
      setSelected(null);
      setStep('record');
      await loadPast();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  const pick = async (camera: boolean) => {
    if (!session) return;
    setError(null);
    setKept(false);
    const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(camera ? 'The camera is off for SHIFTUP. You can still choose a clip.' : 'The photo library is off for SHIFTUP.');
      return;
    }
    const result = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 20 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'] });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setBusy('Uploading');
    try {
      const saved = await uploadNetLabClip(session.id, { uri: asset.uri, mimeType: asset.mimeType }, consent.headers());
      setKept(!saved.cleared);
      await openSession(session.id, 'review');
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  const mark = async (ball: NetLabBall, patch: { runs?: RunValue; wicket?: boolean }) => {
    if (!session) return;
    setError(null);
    try {
      await api(`/api/net-lab/balls/${ball.id}`, { method: 'PATCH', body: patch });
      await openSession(session.id);
    } catch (err) {
      setError(message(err));
    }
  };

  const remove = async (kind: 'session' | 'ball') => {
    if (!session) return;
    if (armed !== kind) {
      setArmed(kind);
      setTimeout(() => setArmed((value) => value === kind ? null : value), 4000);
      return;
    }
    setArmed(null);
    setBusy('Deleting');
    try {
      if (kind === 'session') {
        await api(`/api/net-lab/sessions/${session.id}`, { method: 'DELETE' });
        setSession(null);
        setStep('setup');
        await loadPast();
      } else if (selected) {
        await api(`/api/net-lab/balls/${selected}`, { method: 'DELETE' });
        await openSession(session.id);
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  const current = session?.balls.find((ball) => ball.id === selected) ?? null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: v7.carbon }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl }}>
      {consent.sheet}
      <ReplaySheet ballId={replayId} onClose={() => setReplayId(null)} />
      <Text style={{ fontFamily: pillarDisplay.heavy, fontSize: 28, color: '#F5F4EF' }}>Net Lab</Text>
      <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>One delivery at a time. The scorecard, pitch map and wagon wheel are a simulation.</Text>
      {!!error && <Text style={{ color: colors.danger }}>{error}</Text>}
      {!!busy && <ActivityIndicator size="large" color={colors.gold} />}
      {kept && <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>Saved. A temporary copy is still on this phone.</Text>}

      {step === 'setup' && (
        <View style={card}>
          <Text style={kicker}>Overs</Text>
          <Chips value={overs} onChange={setOvers} options={[['1', '1 over'], ['3', '3 overs'], ['5', '5 overs'], ['open', 'Open']]} />
          {overs === 'open' && <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>Open runs for up to 30 minutes.</Text>}
          <Text style={kicker}>Batter</Text>
          <Chips value={hand} onChange={setHand} options={[['RHB', 'RHB'], ['LHB', 'LHB']]} />
          <Text style={kicker}>Camera</Text>
          <Chips value={cameraEnd} onChange={setCameraEnd} options={[['bowler', 'Behind bowler'], ['batter', 'Behind batter']]} />
          {cameraEnd === 'bowler' && <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>Behind bowler is the recommended view.</Text>}
          <Pressable accessibilityRole="button" onPress={() => consent.run(() => { void start(); })} disabled={!!busy} style={primary}><Text style={primaryText}>Start session</Text></Pressable>
          {past.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" onPress={() => openSession(item.id).catch((err: unknown) => setError(message(err)))} style={row}>
              <Text style={{ color: '#F5F4EF', flex: 1 }}>{OVER_LABEL[item.overs]} · {item.handedness} · {item.balls} balls · {item.runs} runs</Text>
              <Text style={{ color: '#C6FF1A', fontWeight: '700' }}>Open</Text>
            </Pressable>
          ))}
        </View>
      )}

      {step === 'record' && session && (
        <View style={card}>
          <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>{OVER_LABEL[session.overs]} · {session.handedness} · {CAMERA_LABEL[session.cameraEnd]}</Text>
          <Text style={titleSm}>Ball {ballName(session.balls.length)}</Text>
          {session.fullReason && <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>{session.fullReason}</Text>}
          <Pressable accessibilityRole="button" accessibilityLabel="Record one delivery" onPress={() => consent.run(() => { void pick(true); })} disabled={!!busy || session.full} style={primary}>
            <Feather name="video" size={16} color={colors.navy} />
            <Text style={primaryText}>Record</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Choose a clip" onPress={() => consent.run(() => { void pick(false); })} disabled={!!busy || session.full} style={secondary}>
            <Feather name="upload" size={16} color={colors.white} />
            <Text style={{ color: colors.white, fontWeight: '700' }}>Choose a clip</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setStep(session.balls.length ? 'review' : 'setup')}><Text style={{ color: colors.brandSky, fontWeight: '700' }}>Back</Text></Pressable>
        </View>
      )}

      {step === 'review' && session && (
        <View style={{ gap: spacing.md }}>
          <View style={[card, { flexDirection: 'row' }]}>
            <Stat label="Runs" value={String(session.score.runs)} />
            <Stat label="Wickets" value={String(session.score.wickets)} />
            <Stat label="Overs" value={session.score.overs} />
            <Stat label="Run rate" value={session.score.runRate} />
          </View>
          <PitchMap balls={session.balls} hand={session.handedness} selected={selected} onSelect={setSelected} />
          <WagonWheel balls={session.balls} hand={session.handedness} selected={selected} onSelect={setSelected} />
          <View style={card}>
            <Text style={titleSm}>Ball by ball</Text>
            {session.balls.length === 0 && <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>No balls yet.</Text>}
            {session.balls.map((ball) => (
              <Pressable key={ball.id} accessibilityRole="button" onPress={() => setSelected(ball.id)} style={[row, ball.id === selected && { borderColor: colors.gold }]}>
                <Text style={{ color: colors.white, fontWeight: '700' }}>{ball.label}</Text>
                <Text style={{ color: ball.colour }}>{ball.wicket ? 'Wicket' : `${ball.scoredRuns} runs`}</Text>
                <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>{ball.state === 'ready' ? 'Read' : ball.state === 'processing' ? 'Reading' : ball.state === 'manual' ? 'Set the runs' : 'Waiting'}</Text>
              </Pressable>
            ))}
            {current && (
              <View style={{ gap: 10 }}>
                {current.clipUrl && <ReplayButton ballId={current.id} onOpen={setReplayId} />}
                <LowerThird releaseKph={current.ballSpeedKph} />
                <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>{current.note ?? 'Simulated / projected.'}</Text>
                <Text style={{ color: colors.white }}>Shot speed {current.shotSpeedKph === null ? 'not yet' : `${current.shotSpeedKph} km/h`}</Text>
                <Text style={{ color: colors.white }}>Line {current.lineLabel ?? 'not yet'}</Text>
                <Text style={{ color: colors.white }}>Length {current.lengthLabel ?? 'not yet'}</Text>
                <Text style={{ color: colors.white }}>Projected runs {current.projectedRuns === null ? 'not yet' : current.projectedRuns}</Text>
                <Text style={kicker}>Runs</Text>
                <Chips value={String(current.runs ?? current.scoredRuns)} onChange={(value) => mark(current, { runs: Number(value) as RunValue })} options={RUNS.map((n) => [String(n), String(n)] as [string, string])} />
                <Pressable accessibilityRole="button" onPress={() => mark(current, { wicket: !current.wicket })} style={current.wicket ? primary : secondary}>
                  <Text style={current.wicket ? primaryText : { color: colors.white, fontWeight: '700' }}>{current.wicket ? 'Wicket marked' : 'Mark wicket'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => remove('ball')} style={secondary}>
                  <Feather name="trash-2" size={14} color={colors.danger} />
                  <Text style={{ color: colors.danger, fontWeight: '700' }}>{armed === 'ball' ? 'Tap again to delete this ball' : 'Delete this ball'}</Text>
                </Pressable>
              </View>
            )}
          </View>
          {!session.full && (
            <Pressable accessibilityRole="button" onPress={() => setStep('record')} style={primary}><Text style={primaryText}>Record next ball</Text></Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={() => { void import('../../lib/reports').then((m) => m.downloadReport(`/api/reports/net-lab?session=${encodeURIComponent(session.id)}`, 'shiftup-net-lab.pdf')).catch(() => null); }} accessibilityLabel="Download report" style={primary}>
            <Feather name="download" size={16} color={colors.ink} />
            <Text style={primaryText}>Download report</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setStep('setup')}><Text style={{ color: colors.brandSky, fontWeight: '700' }}>Sessions</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => remove('session')} style={secondary}>
            <Feather name="trash-2" size={14} color={colors.danger} />
            <Text style={{ color: colors.danger, fontWeight: '700' }}>{armed === 'session' ? 'Tap again to delete the session' : 'Delete session'}</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

function message(err: unknown) {
  if (err instanceof ApiError) return err.message;
  return err instanceof Error ? err.message : 'That did not work.';
}

function ballName(count: number) {
  return `${Math.floor(count / 6) + 1}.${(count % 6) + 1}`;
}


function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: Array<[T, string]> }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([key, label]) => {
        const on = key === value;
        return (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(key)} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: on ? colors.gold : colors.border, backgroundColor: on ? colors.goldDim : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: on ? colors.gold : '#F5F4EF', fontWeight: '700' }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <View style={{ flex: 1 }}><Text style={kicker}>{label}</Text><Text style={{ fontFamily: pillarDisplay.heavy, color: colors.white, fontSize: 20 }}>{value}</Text></View>;
}

const card = { backgroundColor: '#161816', borderRadius: 4, borderWidth: 1, borderColor: 'rgba(245,244,239,0.16)', padding: spacing.lg, gap: spacing.sm } as const;
const kicker = { color: 'rgba(245,244,239,0.74)', fontSize: 11, letterSpacing: 0.4, textTransform: 'uppercase' as const };
const titleSm = { fontFamily: pillarDisplay.bold, color: '#F5F4EF', fontSize: 18 };
const primary = { minHeight: 44, borderRadius: radius.md, backgroundColor: colors.brandSky, alignItems: 'center' as const, justifyContent: 'center' as const, flexDirection: 'row' as const, gap: 8, paddingHorizontal: 16 };
const primaryText = { color: colors.navy, fontWeight: '700' as const };
const secondary = { minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(245,244,239,0.28)', alignItems: 'center' as const, justifyContent: 'center' as const, flexDirection: 'row' as const, gap: 8, paddingHorizontal: 16 };
const row = { minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(245,244,239,0.16)', paddingHorizontal: 10, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 };
