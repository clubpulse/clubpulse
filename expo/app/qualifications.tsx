// Qualifications: log a course you have completed. Phase 10B: presentation only. The screen shows what the
// person has logged and makes no claim about verification.
import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { Btn, EmptyState, Field, LoadingState, Notice, Row, RowList, SectionLabel, WsPage } from '../components/workspaces/Kit';

type Course = { id: string; name: string; category: string };
type Mine = { id: string; completed_date: string; course: { name: string } | { name: string }[] | null };
type Payload = { clubId: string | null; courses: Course[]; mine: Mine[]; unavailable: string | null };

export default function QualificationsScreen() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [course, setCourse] = useState(0);
  const [date, setDate] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  function load() {
    api<Payload>('/api/qualifications').then(setData).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load qualifications.'));
  }
  useEffect(load, []);

  async function log() {
    if (!data) return;
    setError(null); setNotice(null);
    try {
      await api('/api/qualifications', { method: 'POST', body: { courseTypeId: data.courses[course]?.id, completedDate: date } });
      setNotice('Saved.');
      setDate('');
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save that.');
    }
  }

  const nameOf = (q: Mine) => Array.isArray(q.course) ? q.course[0]?.name : q.course?.name;
  const mine = data?.mine ?? [];
  return (
    <WsPage title="Qualifications" intro="Log a course you have completed.">
      {data?.unavailable && <Notice tone="warn">{data.unavailable}</Notice>}
      {!data?.clubId && data && <Notice tone="info">Join a club before you log a qualification.</Notice>}
      {!data && !error && <LoadingState label="Loading qualifications" />}
      {!!error && <Notice tone="bad">{error}</Notice>}
      {!!notice && <Notice tone="good">{notice}</Notice>}
      <SectionLabel>Yours</SectionLabel>
      {mine.length > 0 ? (
        <RowList>
          {mine.map((q, i) => <Row key={q.id} title={nameOf(q) ?? 'Course'} sub={q.completed_date} last={i === mine.length - 1} />)}
        </RowList>
      ) : <EmptyState title="Nothing logged yet" />}
      {!!data?.courses.length && (
        <>
          <SectionLabel>Log one</SectionLabel>
          <Row title={data.courses[course]?.name ?? ''} sub="Selected course" last />
          <Btn label="Next course" onPress={() => setCourse((n) => (n + 1) % data.courses.length)} />
          <Field label="Date completed" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" hint="Year, month, day." autoCapitalize="none" keyboardType="numbers-and-punctuation" />
          <Btn label="Save" kind="primary" full onPress={log} />
        </>
      )}
    </WsPage>
  );
}
