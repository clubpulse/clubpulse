// Parent: Safety and Approvals, as in the SHIFTUP V6 app dashboard (Parent > Safety). Always free. Every row opens a screen the
// app already has; nothing here changes how approvals, consent or reports work.

import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoles } from '../../hooks/useRoles';
import { C, CreamCard, List, Note, Page, Section, Title } from '../../components/v6/Blocks';
import { colors } from '../../constants/theme';

export default function SafetyTab() {
  const router = useRouter();
  const { juniors, refresh } = useRoles();
  const linked = juniors.filter((j) => j.link_status !== 'pending');
  const go = (p: string) => () => router.push(p as never);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Page bar onRefresh={refresh}>
        <Title title="Safety" tag="ALWAYS FREE" />
        <Note text="If a child is in immediate danger, call 999." />
        <Section title="Consent" />
        {linked.length === 0 ? <Note text="No linked juniors yet." /> : (
          <List items={linked.map((j) => ({
            key: j.id, title: j.full_name, sub: j.consent_given ? 'Consent is given' : 'Consent is needed before they can take part',
            color: j.consent_given ? '#10251E' : C.amber, icon: 'shield-checkmark-outline', tag: j.consent_given ? 'Given' : 'Needed', tagColor: j.consent_given ? '#10251E' : C.amber,
            onPress: () => router.push({ pathname: '/junior/[id]', params: { id: j.junior_id } } as never),
          }))} />
        )}
        <Section title="Coach outreach approvals" />
        <List items={[
          { title: 'Coach outreach requests', sub: 'Messages come to you, never your child. You decide who can contact them.', color: '#10251E', icon: 'shield-checkmark-outline', tag: 'Review',
            onPress: () => router.push({ pathname: '/web', params: { path: '/parent/community', title: 'Coach outreach' } } as never) },
        ]} />
        <CreamCard label="SAFEGUARDING" title="Report a concern" body="Always free. Tell the club safeguarding lead. Every report is logged. You can also call the NSPCC helpline on 0808 800 5000." cta="Report a Concern" onPress={go('/report-concern')} />
      </Page>
    </SafeAreaView>
  );
}
