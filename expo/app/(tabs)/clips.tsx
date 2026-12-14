// Coach: Reviews, laid out as in the SHIFTUP V6 app dashboard (Reviews tab): a title, a Pending / Completed switch and one row per
// student clip. A student appears under Pending until their first clip is analysed. Presentation only: the data is the same
// roster as My Students (/api/coach/students) and a coach waiting for a DBS check still cannot work with under-18s.

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { api } from '../../lib/api';
import { LogoLoader } from '../../components/LogoLoader';
import { C, Button, InfoCard, List, Note, Page, Seg, Title, type Row } from '../../components/v6/Blocks';

type Student = { id: string; name: string; junior: boolean; sessions: number; lastSession: string; mark: number | null; fix: string | null; blocked: boolean };
type Data = { access: 'full' | 'limited'; students: Student[] };
type View_ = 'pending' | 'done';
const NOT_A_COACH = 'This is for coaches.';

export default function Reviews() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<View_>('pending');
  const load = useCallback(async () => {
    try { setData(await api('/api/coach/students')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your reviews.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const web = (path: string, title: string, camera = false) => router.push({ pathname: '/web', params: { path, title, ...(camera ? { camera: '1' } : {}) } } as never);
  const students = (data?.students ?? []).filter((s) => !s.blocked);
  const pending = students.filter((s) => s.mark === null);
  const done = students.filter((s) => s.mark !== null);
  const shown = view === 'pending' ? pending : done;

  const rows: Row[] = shown.map((s) => ({
    key: s.id, title: s.name,
    sub: view === 'pending' ? `${s.sessions} session${s.sessions === 1 ? '' : 's'} · waiting for their first clip` : `Mark ${s.mark} · Fix: ${s.fix || 'none written'}`,
    color: view === 'pending' ? C.amber : C.lime, icon: view === 'pending' ? 'film-outline' : 'checkmark-circle-outline',
    tag: s.junior ? 'Via parent' : view === 'pending' ? 'Pending' : 'Done', tagColor: s.junior ? C.cream : view === 'pending' ? C.amber : C.lime,
    onPress: () => router.push('/player-progress' as never),
  }));

  return (
    <Page bar top onRefresh={load}>
      <Title title="Clip Reviews" tag={data ? `${pending.length} PENDING` : undefined} />
      {!data && !error && <View style={{ paddingVertical: 48 }}><LogoLoader size="large" /></View>}
      {error === NOT_A_COACH && (
        <>
          <InfoCard label="ONE STEP LEFT" text="Finish your coach profile" sub="Your reviews appear here once your profile is set up and a student books a session." color={C.lime} />
          <Button primary text="Set up my coach profile" onPress={() => web('/coach', 'Coach profile')} />
          <Button text="Film or upload a clip" onPress={() => web('/analyse', 'Analyse', true)} />
        </>
      )}
      {!!error && error !== NOT_A_COACH && (
        <>
          <InfoCard label="COULD NOT LOAD" text="Your reviews did not load." sub={error} color={C.pinkB} />
          <Button text="Try again" onPress={load} />
        </>
      )}
      {data && (
        <>
          {data.access === 'limited' && <InfoCard label="LIMITED ACCESS" text="Your DBS check is not verified yet, so under-18 clips are hidden." color={C.amber} />}
          <Seg<View_> value={view} onChange={setView} items={[['pending', 'Pending'], ['done', 'Completed']]} />
          {rows.length > 0 ? <List items={rows} /> : (
            <InfoCard label={view === 'pending' ? 'ALL CAUGHT UP' : 'NOTHING YET'} text={view === 'pending' ? 'No students are waiting on a clip.' : 'Reviewed clips appear here.'} color={C.lime} bg={C.card} border={C.line} />
          )}
          <Button primary text="Film or upload a clip" onPress={() => web('/analyse', 'Analyse', true)} />
          <Note text="Tap a row for the student's full technique history." />
        </>
      )}
    </Page>
  );
}
