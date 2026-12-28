// For coaches on the phone: build an AI plan for a linked player or squad, edit it and approve it, and a queue of plans
// players have sent to be verified. Mirrors the web Coach Desk. The server checks the coach is linked to every player.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, ApiError } from '../lib/api';
import { colors, fonts, radius, spacing } from '../constants/theme';
import { IQ_LIST, IQ_PILLAR_TITLES } from '../lib/cricketIq';

type Day = { day: number; title: string; minutes: number; activity: string };
type Plan = { summary: string; days: Day[] };
export type BuilderPlayer = { id: string; name: string };
export type BuilderSquad = { id: string; name: string; playerIds: string[] };
export type ReviewPlan = { id: string; playerId: string; playerName: string; focus: string; sessions: number; minutes: number; plan: Plan; fromAi: boolean };

const ROLES = [
  { key: 'batter', label: 'Batter' }, { key: 'bowler', label: 'Bowler' }, { key: 'all-rounder', label: 'All-rounder' },
  { key: 'keeper', label: 'Keeper' }, { key: 'new', label: 'New to cricket' },
];
const EXPERIENCE = [{ key: 'beginner', label: 'Beginner' }, { key: 'improving', label: 'Improving' }, { key: 'experienced', label: 'Experienced' }];

function Chip({ label, on, onPress, off }: { label: string; on: boolean; onPress: () => void; off?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={off} style={[styles.chip, on && styles.chipOn, off && { opacity: 0.4 }]}>
      <Text style={[styles.chipText, on && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

function DayEditor({ days, onChange }: { days: Day[]; onChange: (days: Day[]) => void }) {
  const set = (i: number, patch: Partial<Day>) => onChange(days.map((d, n) => (n === i ? { ...d, ...patch } : d)));
  return (
    <View style={{ gap: spacing.sm }}>
      {days.map((d, i) => (
        <View key={d.day} style={[styles.card, { backgroundColor: colors.background }]}>
          <Text style={styles.dayLabel}>DAY {d.day} · {d.minutes} MIN</Text>
          <TextInput value={d.title} onChangeText={(t) => set(i, { title: t })} maxLength={60} style={styles.input} placeholderTextColor={colors.textSubtle} />
          <TextInput value={d.activity} onChangeText={(t) => set(i, { activity: t })} maxLength={500} multiline style={[styles.input, { minHeight: 88 }]} placeholderTextColor={colors.textSubtle} />
        </View>
      ))}
    </View>
  );
}

export function CoachPlanBuilder({ players, squads, onDone }: { players: BuilderPlayer[]; squads: BuilderSquad[]; onDone: () => void }) {
  const [mode, setMode] = useState<'player' | 'squad'>('player');
  const [playerIndex, setPlayerIndex] = useState(0);
  const [squadIndex, setSquadIndex] = useState(0);
  const [focus, setFocus] = useState('');
  const [role, setRole] = useState('all-rounder');
  const [experience, setExperience] = useState('improving');
  const [sessions, setSessions] = useState(3);
  const [minutes, setMinutes] = useState(30);
  const [guidance, setGuidance] = useState('');
  const [preview, setPreview] = useState<{ plan: Plan; fromAi: boolean; players: number } | null>(null);
  const [coachNote, setCoachNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (players.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={fonts.title}>AI Coach Plan Builder</Text>
        <Text style={fonts.small}>You can build plans for players you are linked to through a squad or a confirmed session.</Text>
      </View>
    );
  }

  const target = mode === 'squad' ? { squadId: squads[squadIndex]?.id } : { playerId: players[playerIndex]?.id };
  const request = { ...target, focus, role, sessions, minutes, experience, guidance };
  const ready = focus.trim().length >= 3 && !!(mode === 'squad' ? target.squadId : target.playerId);

  const build = async () => {
    setBusy(true); setError(null); setDone(null);
    try { setPreview(await api('/api/academy/coach', { method: 'POST', body: { action: 'build_plan', ...request } })); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not build the plan.'); }
    finally { setBusy(false); }
  };
  const approve = async () => {
    if (!preview) return;
    setBusy(true); setError(null);
    try {
      const res = await api<{ count: number }>('/api/academy/coach', { method: 'POST', body: { action: 'approve_plan', ...request, plan: preview.plan, fromAi: preview.fromAi, coachNote } });
      setDone(`Plan verified and sent to ${res.count} player${res.count === 1 ? '' : 's'}.`);
      setPreview(null); setCoachNote(''); setFocus('');
      onDone();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save the plan.'); }
    finally { setBusy(false); }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.card}>
        <Text style={fonts.title}>AI Coach Plan Builder</Text>
        <View style={styles.row}>
          <Chip label="One player" on={mode === 'player'} onPress={() => setMode('player')} />
          <Chip label="Squad" on={mode === 'squad'} onPress={() => setMode('squad')} off={squads.length === 0} />
        </View>
        <Text style={styles.label}>{mode === 'player' ? 'Player' : 'Squad'}</Text>
        <View style={styles.row}>
          {mode === 'player'
            ? players.map((p, i) => <Chip key={p.id} label={p.name} on={i === playerIndex} onPress={() => setPlayerIndex(i)} />)
            : squads.map((s, i) => <Chip key={s.id} label={`${s.name} (${s.playerIds.length})`} on={i === squadIndex} onPress={() => setSquadIndex(i)} />)}
        </View>
        <Text style={styles.label}>Focus</Text>
        <TextInput value={focus} onChangeText={setFocus} maxLength={200} placeholder="For example, playing spin" placeholderTextColor={colors.textSubtle} style={styles.input} />
        <Text style={styles.label}>Player type</Text>
        <View style={styles.row}>{ROLES.map((r) => <Chip key={r.key} label={r.label} on={role === r.key} onPress={() => setRole(r.key)} />)}</View>
        <Text style={styles.label}>Experience</Text>
        <View style={styles.row}>{EXPERIENCE.map((x) => <Chip key={x.key} label={x.label} on={experience === x.key} onPress={() => setExperience(x.key)} />)}</View>
        <Text style={styles.label}>Sessions a week</Text>
        <View style={styles.row}>{[2, 3, 4, 5].map((n) => <Chip key={n} label={String(n)} on={sessions === n} onPress={() => setSessions(n)} />)}</View>
        <Text style={styles.label}>Minutes each</Text>
        <View style={styles.row}>{[15, 30, 45].map((n) => <Chip key={n} label={String(n)} on={minutes === n} onPress={() => setMinutes(n)} />)}</View>
        <Text style={styles.label}>Guidance for the AI (optional)</Text>
        <TextInput value={guidance} onChangeText={setGuidance} maxLength={500} multiline placeholder="Anything you want the week to cover" placeholderTextColor={colors.textSubtle} style={[styles.input, { minHeight: 72 }]} />
        <Pressable accessibilityRole="button" onPress={build} disabled={busy || !ready} style={[styles.primary, (busy || !ready) && { opacity: 0.5 }]}>
          <Text style={styles.primaryText}>{busy && !preview ? 'Building' : 'Build AI coach plan'}</Text>
        </Pressable>
      </View>

      {error && <Text style={{ color: '#F8509A' }}>{error}</Text>}
      {done && <Text style={{ color: colors.gold }}>{done}</Text>}

      {preview && (
        <View style={styles.card}>
          <Text style={styles.label}>Preview, for {preview.players} player{preview.players === 1 ? '' : 's'}</Text>
          <TextInput value={preview.plan.summary} onChangeText={(t) => setPreview({ ...preview, plan: { ...preview.plan, summary: t } })} maxLength={300} multiline style={[styles.input, { minHeight: 72 }]} />
          <DayEditor days={preview.plan.days} onChange={(days) => setPreview({ ...preview, plan: { ...preview.plan, days } })} />
          <Text style={styles.label}>Your note to the player</Text>
          <TextInput value={coachNote} onChangeText={setCoachNote} maxLength={500} multiline style={[styles.input, { minHeight: 72 }]} placeholderTextColor={colors.textSubtle} />
          <Pressable accessibilityRole="button" onPress={approve} disabled={busy} style={[styles.primary, busy && { opacity: 0.5 }]}><Text style={styles.primaryText}>{busy ? 'Saving' : 'Approve & assign'}</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={build} disabled={busy} style={styles.quiet}><Text style={styles.quietText}>Build again</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function ReviewCard({ item, onChanged }: { item: ReviewPlan; onChanged: () => void }) {
  const [days, setDays] = useState<Day[]>(item.plan.days);
  const [open, setOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (action: 'verify_plan' | 'request_changes') => {
    setBusy(true); setError(null);
    try {
      await api('/api/academy/coach', {
        method: 'POST',
        body: { action, planId: item.id, note: noteText, ...(action === 'verify_plan' ? { edits: days.map((d) => ({ day: d.day, title: d.title, activity: d.activity })) } : {}) },
      });
      onChanged();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save that.'); }
    finally { setBusy(false); }
  };

  return (
    <View style={styles.card}>
      <Text style={fonts.title}>{item.playerName}</Text>
      <Text style={fonts.small}>{item.focus} · {item.sessions} sessions of {item.minutes} minutes{item.fromAi ? ' · AI plan' : ' · Library plan'}</Text>
      <Text style={fonts.regular}>{item.plan.summary}</Text>
      <Pressable accessibilityRole="button" onPress={() => setOpen((v) => !v)} style={styles.quiet}><Text style={styles.quietText}>{open ? 'Hide the days' : 'Open the days'}</Text></Pressable>
      {open && <DayEditor days={days} onChange={setDays} />}
      <Text style={styles.label}>Your note (needed to request changes)</Text>
      <TextInput value={noteText} onChangeText={setNoteText} maxLength={500} multiline style={[styles.input, { minHeight: 72 }]} placeholderTextColor={colors.textSubtle} />
      {error && <Text style={{ color: '#F8509A', fontSize: 13 }}>{error}</Text>}
      <Pressable accessibilityRole="button" onPress={() => act('verify_plan')} disabled={busy} style={[styles.primary, busy && { opacity: 0.5 }]}><Text style={styles.primaryText}>Verify plan</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => act('request_changes')} disabled={busy || noteText.trim().length < 3} style={[styles.quiet, (busy || noteText.trim().length < 3) && { opacity: 0.5 }]}><Text style={styles.quietText}>Request changes</Text></Pressable>
    </View>
  );
}

export function PlansToVerify({ items, onChanged }: { items: ReviewPlan[]; onChanged: () => void }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Text style={fonts.heading}>Plans to verify</Text>
      {items.length === 0 ? <Text style={fonts.small}>Nothing is waiting for you.</Text> : items.map((item) => <ReviewCard key={item.id} item={item} onChanged={onChanged} />)}
    </View>
  );
}

/** Linked coaches set any Cricket IQ bite for a player they coach, with an optional short note. */
export function CoachIqAssign({ players }: { players: BuilderPlayer[] }) {
  const [playerIndex, setPlayerIndex] = useState(0);
  const [biteId, setBiteId] = useState(IQ_LIST[0].id);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (players.length === 0) return null;

  const send = async () => {
    setBusy(true); setError(null); setDone(null);
    try {
      await api('/api/academy/iq', { method: 'POST', body: { action: 'assign', playerId: players[playerIndex]?.id, biteId, note: noteText } });
      setDone('Set for your player.'); setNoteText('');
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not set that.'); }
    finally { setBusy(false); }
  };

  return (
    <View style={styles.card}>
      <Text style={fonts.title}>Set a Cricket IQ bite</Text>
      <Text style={styles.label}>Player</Text>
      <View style={styles.row}>{players.map((p, i) => <Chip key={p.id} label={p.name} on={i === playerIndex} onPress={() => setPlayerIndex(i)} />)}</View>
      <Text style={styles.label}>Bite</Text>
      {Object.keys(IQ_PILLAR_TITLES).map((pillar) => (
        <View key={pillar} style={{ gap: spacing.xs }}>
          <Text style={fonts.small}>{IQ_PILLAR_TITLES[pillar]}</Text>
          <View style={styles.row}>{IQ_LIST.filter((b) => b.pillar === pillar).map((b) => <Chip key={b.id} label={b.title} on={b.id === biteId} onPress={() => setBiteId(b.id)} />)}</View>
        </View>
      ))}
      <Text style={styles.label}>Short note (optional)</Text>
      <TextInput value={noteText} onChangeText={setNoteText} maxLength={200} style={styles.input} placeholderTextColor={colors.textSubtle} />
      <Pressable accessibilityRole="button" onPress={send} disabled={busy} style={[styles.primary, busy && { opacity: 0.5 }]}><Text style={styles.primaryText}>{busy ? 'Saving' : 'Set this bite'}</Text></Pressable>
      {error && <Text style={[fonts.small, { color: '#F8509A' }]}>{error}</Text>}
      {done && <Text style={fonts.small}>{done}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.navyLight, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.navyBorder, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  label: { color: colors.textMuted as string, fontSize: 13, fontWeight: '700', marginTop: spacing.xs },
  dayLabel: { color: '#2DD4BF', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  input: { borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.md, color: colors.white, fontSize: 16, padding: 12 },
  chip: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.navyBorder, paddingHorizontal: 14, paddingVertical: 12, minHeight: 44, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  primary: { backgroundColor: colors.gold, borderRadius: radius.md, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  primaryText: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  quiet: { borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.md, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  quietText: { color: colors.white, fontSize: 15, fontWeight: '700' },
});
