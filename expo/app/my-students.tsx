// Coach: My Students, laid out as in the SHIFTUP V6 app dashboard (Students tab): header with the roster size, filter chips, one
// row per student with their mark and fix, and the note about wellness. Tap a student for their latest fix and the next steps. A
// coach waiting for a valid DBS check has limited access and cannot work with under-18s yet.
// Presentation only: the data and the access rules come from /api/coach/students unchanged.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { LogoLoader } from '../components/LogoLoader';
import { C, Button, Chips, CreamCard, Header, InfoCard, List, Note, Page, Section, Stats, Tiles, type Row } from '../components/v6/Blocks';
import { COACH_CHAT_ENABLED } from '../constants/features';
import { downloadReport } from '../lib/reports';

type Student = { id: string; name: string; junior: boolean; sessions: number; lastSession: string; mark: number | null; fix: string | null; blocked: boolean };
type Data = { access: 'full' | 'limited'; students: Student[] };
type Filter = 'all' | 'adult' | 'u18';

const NOT_A_COACH = 'This is for coaches.';
const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

export default function MyStudents({ tab }: { tab?: boolean } = {}) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setData(await api('/api/coach/students')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your students.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openWeb = (path: string, title: string) => router.push({ pathname: '/web', params: { path, title } } as never);
  const students = data?.students ?? [];
  const shown = students.filter((s) => filter === 'all' || (filter === 'adult' ? !s.junior : s.junior));
  const awaiting = students.filter((s) => !s.blocked && s.mark === null).length;
  const notACoach = error === NOT_A_COACH;

  const rows: Row[] = shown.map((s) => {
    const colour = s.junior ? C.cream : C.lime;
    const isOpen = open === s.id;
    return {
      key: s.id,
      title: s.name,
      sub: s.blocked ? 'Waiting for your DBS check' : s.mark !== null ? `Mark ${s.mark} · Fix: ${s.fix ? s.fix : 'none written'}` : `${s.sessions} session${s.sessions === 1 ? '' : 's'} · no clip analysed yet`,
      color: colour, icon: 'person-outline',
      tag: s.junior ? 'Via parent' : 'Direct', tagColor: colour,
      onPress: () => setOpen(isOpen ? null : s.id),
      children: isOpen ? (
        <View style={st.detail}>
          <Text style={st.detailMeta}>{s.junior ? 'Under 18 · ' : ''}{s.sessions} session{s.sessions === 1 ? '' : 's'} · last {day(s.lastSession)}</Text>
          {s.blocked ? <Text style={st.detailFix}>You can work with this student once your DBS check is verified.</Text> : (
            <>
              {s.mark !== null && <Text style={st.markLine}>Latest mark <Text style={{ color: '#10251E' }}>{s.mark}</Text></Text>}
              <Text style={st.detailFix}>{s.mark === null ? 'No clip analysed yet. Ask them to upload one from the Analysis tab.' : s.fix || 'Analysed. No fix was written for this clip.'}</Text>
              <View style={st.actions}>
                {COACH_CHAT_ENABLED && (
                  <Pressable onPress={() => router.push({ pathname: '/coach-chat', params: { with: s.id, name: s.name } } as never)} accessibilityRole="button" style={[st.pill, { backgroundColor: C.lime, borderColor: C.lime }]}>
                    <Ionicons name="chatbubble-outline" size={15} color={C.ink} /><Text style={[st.pillText, { color: C.ink }]}>Message</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => router.push({ pathname: '/player-progress', params: { player: s.id } } as never)} accessibilityRole="button" style={st.pill}><Text style={st.pillText}>Full history</Text></Pressable>
              </View>
            </>
          )}
        </View>
      ) : null,
    };
  });

  return (
    <Page bar={tab} onRefresh={load}>
      <Header sub={data ? `Active roster · ${students.length} player${students.length === 1 ? '' : 's'}` : 'Active roster'} title="My Students" />
      <Pressable onPress={() => { void downloadReport('/api/reports/squad', 'shiftup-squad.pdf').catch(() => null); }} accessibilityRole="button" accessibilityLabel="Download report" style={{ minHeight: 48, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: '#C6FF1A', borderRadius: 6, marginBottom: 12 }}>
        <Ionicons name="download-outline" size={18} color="#0A1024" />
        <Text style={{ color: '#0A1024', fontWeight: '800' }}>Download report</Text>
      </Pressable>

      {data?.access === 'limited' && (
        <InfoCard label="LIMITED ACCESS" text="Your DBS check is not verified yet, so you cannot work with under-18s." sub="Your club admin can verify it." color={C.amber} />
      )}

      {!data && !error && <View style={{ paddingVertical: 48 }}><LogoLoader size="large" /></View>}

      {notACoach && (
        <>
          <InfoCard label="ONE STEP LEFT" text="Finish your coach profile" sub="You have the coach role, but your coach profile is not set up yet. Add your details and your students appear here as soon as someone books a session." color={C.lime} />
          <Button primary text="Set up my coach profile" onPress={() => openWeb('/coach', 'Coach profile')} />
        </>
      )}
      {!!error && !notACoach && (
        <>
          <InfoCard label="COULD NOT LOAD" text="Your students did not load." sub={error} color={C.pinkB} />
          <Button text="Try again" onPress={load} />
        </>
      )}

      {data && (
        <>
          <Stats items={[{ l: 'Students', v: students.length }, { l: 'Sessions', v: students.reduce((n, x) => n + x.sessions, 0) }, { l: 'Awaiting a clip', v: awaiting, c: awaiting ? C.amber : '#101211' }]} />
          <Chips<Filter> value={filter} onChange={setFilter} items={[['all', 'All'], ['adult', 'Senior'], ['u18', 'U-18 (via Parent)']]} />
          {rows.length > 0 ? <List items={rows} /> : (
            <InfoCard label={students.length === 0 ? 'NO STUDENTS YET' : 'NOBODY HERE'} text={students.length === 0 ? 'They appear here when someone books a session with you.' : 'No students match this filter.'} color={C.lime} bg={C.card} border={C.line}
              sub={students.length === 0 ? 'Open Sessions to see what is coming up.' : undefined} />
          )}
          <Note text="Wellness is never shown for under-18s. Tap a student for their latest fix and full history." />
        </>
      )}

      {(data || notACoach) && (
        <>
          <Section title="Coach tools" />
          <Tiles items={[
            { label: 'REVIEWS', title: 'Student clips', sub: 'Pending and completed', color: C.amber, icon: 'film-outline', onPress: () => router.navigate('/(tabs)/clips' as never) },
            { label: 'SESSIONS', title: '1-to-1 and groups', sub: 'Upcoming and past', color: C.teal, icon: 'calendar-outline', onPress: () => router.navigate('/(tabs)/sessions' as never) },
            { label: 'PAYOUTS', title: 'Prices and earnings', sub: 'Your two price sheets', color: C.cream, icon: 'wallet-outline', onPress: () => openWeb('/coach/payouts', 'Payouts & Pricing') },
          ]} />
          <CreamCard label="SAFEGUARDING" title="Something not right?" body="Report a concern straight to the club safeguarding lead. Every report is logged." cta="Report a Concern" onPress={() => router.push('/report-concern' as never)} />
        </>
      )}
    </Page>
  );
}

const st = StyleSheet.create({
  detail: { paddingHorizontal: 12, paddingBottom: 12, gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 },
  detailMeta: { fontSize: 12, color: C.w },
  markLine: { fontSize: 14, fontWeight: '700', color: '#101211' },
  detailFix: { fontSize: 13, lineHeight: 19, color: '#3d4440' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  pill: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(16,18,17,0.18)', flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 13, fontWeight: '800', color: '#101211' },
});
