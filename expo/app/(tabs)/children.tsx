// Parent: My Juniors, laid out as in the SHIFTUP V6 app dashboard (Parent > My Juniors). The linked juniors come from the
// roles the app already loads; each opens its own screen. The Calendar segment is the website's own parent calendar.
// Presentation only: consent and link rules are unchanged and still enforced by the server.

import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoles } from '../../hooks/useRoles';
import WebScreen from '../web';
import { C, Button, Header, InfoCard, List, Note, Page, Section, Seg, Tiles, type Row } from '../../components/v6/Blocks';
import { LogoLoader } from '../../components/LogoLoader';
import { colors } from '../../constants/theme';

type View_ = 'juniors' | 'calendar';

export default function MyJuniorsTab() {
  const router = useRouter();
  const { juniors, loading, refresh } = useRoles();
  const [view, setView] = useState<View_>('juniors');

  const rows: Row[] = juniors.map((j) => {
    const waiting = j.link_status === 'pending';
    const noConsent = !j.consent_given;
    return {
      key: j.id,
      title: `${j.full_name}${j.age_group ? ` · ${j.age_group}` : ''}`,
      sub: waiting ? 'Waiting for your club to approve the link' : noConsent ? 'Consent needed before they can take part' : 'Consent active · Community off',
      color: waiting || noConsent ? C.amber : C.lime, icon: 'person-outline',
      tag: waiting ? 'Pending' : noConsent ? 'Consent' : 'Consent', tagColor: waiting || noConsent ? C.amber : C.lime,
      onPress: () => router.push({ pathname: '/junior/[id]', params: { id: j.junior_id } } as never),
    };
  });

  if (view === 'calendar') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
        <View style={{ padding: 16, paddingBottom: 0 }}><Seg<View_> value={view} onChange={setView} items={[['juniors', 'Juniors'], ['calendar', 'Calendar']]} /></View>
        <View style={{ flex: 1 }}><WebScreen path="/parent/calendar" title="Calendar" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Page bar onRefresh={refresh}>
        <Header sub="Parent account" title="My Juniors" />
        <Seg<View_> value={view} onChange={setView} items={[['juniors', 'Juniors'], ['calendar', 'Calendar']]} />
        {loading && juniors.length === 0 && <View style={{ paddingVertical: 40 }}><LogoLoader size="large" /></View>}
        {!loading && juniors.length === 0 && (
          <InfoCard label="NO JUNIORS YET" text="Add your child to link them to their club." sub="Under-16s need a linked parent before they can take part. The club approves each link." color={C.lime} bg={C.card} border={C.line} />
        )}
        {rows.length > 0 && <List items={rows} />}
        <Button primary text="Add a junior" onPress={() => router.push('/register-child' as never)} />
        <Note text="Parent Pass links up to 3 junior profiles. Under-18s have no private adult-to-child messaging; everything comes to you." />
        <Section title="Quick actions" />
        <Tiles items={[
          { label: 'BOOK A COACH', title: '1-to-1 session', sub: 'DBS-verified coaches', color: C.amber, icon: 'calendar-outline', onPress: () => router.push({ pathname: '/web', params: { path: '/coaching', title: 'Coaches' } } as never) },
          { label: 'CLIP REVIEW', title: 'Request a review', sub: 'You approve and pay', color: C.teal, icon: 'film-outline', onPress: () => router.push({ pathname: '/web', params: { path: '/coaching', title: 'Clip review' } } as never) },
        ]} />
      </Page>
    </SafeAreaView>
  );
}
