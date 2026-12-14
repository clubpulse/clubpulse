// Coach: Sessions, laid out as in the SHIFTUP V6 app dashboard (Sessions tab): a title, an Upcoming / Past switch, the calendar
// rows, and links to Small-Group Sessions and Payouts. Presentation only: the bookings come from /api/coach/sessions, which
// reads the same table as the website. An under-18 shows by first name until the coach's DBS check is valid.

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { api } from '../../lib/api';
import { LogoLoader } from '../../components/LogoLoader';
import { C, Button, Calendar, InfoCard, Note, Page, Section, Seg, Stats, Tiles, Title, type CalRow } from '../../components/v6/Blocks';

type Booking = { id: string; date: string; time: string | null; status: string; paid: number; title: string; player: string; junior: boolean };
type Data = { access: 'full' | 'limited'; today: string; sessions: Booking[] };
type Which = 'upcoming' | 'past';
const NOT_A_COACH = 'This is for coaches.';

const parts = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return { day: '', date: iso.slice(0, 10) };
  return { day: d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase(), date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
};

export default function Sessions() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [which, setWhich] = useState<Which>('upcoming');
  const load = useCallback(async () => {
    try { setData(await api('/api/coach/sessions')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your sessions.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const web = (path: string, title: string) => router.push({ pathname: '/web', params: { path, title } } as never);
  const all = data?.sessions ?? [];
  const today = data?.today ?? '';
  const upcoming = all.filter((b) => b.date >= today && b.status !== 'completed');
  const past = all.filter((b) => !(b.date >= today && b.status !== 'completed')).reverse();
  const shown = which === 'upcoming' ? upcoming : past;
  const earned = all.filter((b) => b.status === 'completed').reduce((n, b) => n + b.paid, 0);

  const cal: CalRow[] = shown.map((b) => ({
    ...parts(b.date), title: `${b.title} · ${b.player}`, sub: `${b.time ? `${b.time.slice(0, 5)} · ` : ''}${b.junior ? 'Under 18, via parent' : 'Direct'}`,
    status: b.status === 'completed' ? 'DONE' : b.status === 'confirmed' ? 'BOOKED' : b.status.toUpperCase(), color: b.junior ? C.cream : b.status === 'completed' ? C.teal : C.lime,
  }));

  return (
    <Page bar top onRefresh={load}>
      <Title title="My Sessions" tag={data ? `${upcoming.length} UPCOMING` : undefined} />
      {!data && !error && <View style={{ paddingVertical: 48 }}><LogoLoader size="large" /></View>}
      {error === NOT_A_COACH && (
        <>
          <InfoCard label="ONE STEP LEFT" text="Finish your coach profile" sub="Your sessions appear here once your profile is set up and someone books you." color={C.lime} />
          <Button primary text="Set up my coach profile" onPress={() => web('/coach', 'Coach profile')} />
        </>
      )}
      {!!error && error !== NOT_A_COACH && (
        <>
          <InfoCard label="COULD NOT LOAD" text="Your sessions did not load." sub={error} color={C.pinkB} />
          <Button text="Try again" onPress={load} />
        </>
      )}
      {data && (
        <>
          <Stats items={[{ l: 'Upcoming', v: upcoming.length }, { l: 'Past', v: past.length }, { l: 'Scores earned', v: earned, c: C.lime }]} />
          <Seg<Which> value={which} onChange={setWhich} items={[['upcoming', 'Upcoming'], ['past', 'Past']]} />
          {cal.length > 0 ? <Calendar items={cal} /> : (
            <InfoCard label={which === 'upcoming' ? 'NOTHING BOOKED' : 'NO PAST SESSIONS'} text={which === 'upcoming' ? 'New bookings appear here.' : 'Finished sessions appear here.'} color={C.lime} bg={C.card} border={C.line} />
          )}
          <Section title="Manage" />
          <Tiles items={[
            { label: 'LISTINGS', title: 'My sessions', sub: 'Create and edit', color: C.lime, icon: 'calendar-outline', onPress: () => web('/coaching?tab=coach', 'My sessions') },
            { label: 'GROUPS', title: 'Small-Group Sessions', sub: 'Up to six players', color: C.teal, icon: 'people-outline', onPress: () => web('/small-group', 'Small-Group Sessions') },
            { label: 'PAYOUTS', title: 'Prices and earnings', sub: 'Your two price sheets', color: C.cream, icon: 'wallet-outline', onPress: () => web('/coach/payouts', 'Payouts & Pricing') },
          ]} />
          <Note text="Bookings, prices and payouts are managed on the website pages above." />
        </>
      )}
    </Page>
  );
}
