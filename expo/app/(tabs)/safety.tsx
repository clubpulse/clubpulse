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
  const waiting = juniors.filter((j) => j.link_status === 'pending' || !j.consent_given).length;
  const go = (p: string) => () => router.push(p as never);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Page bar onRefresh={refresh}>
        <Title title="Safety and Approvals" tag="ALWAYS FREE" />
        <Section title="Approvals and consent" action={waiting ? `${waiting} waiting` : undefined} onAction={go('/(tabs)/children')} />
        <List items={[
          { title: 'Coach outreach requests', sub: 'Messages come to you, never your child. You decide who can contact them.', color: C.lime, icon: 'shield-checkmark-outline', tag: 'Review', onPress: go('/community/approvals') },
          { title: 'Consent and privacy', sub: 'Community off by default, clips private, wellness sharing off.', color: C.cream, icon: 'lock-closed-outline', onPress: go('/parent-controls') },
          { title: 'How safeguarding works', sub: 'Age rules, DBS-verified coaches and how reports are handled.', color: C.teal, icon: 'document-text-outline', onPress: go('/safeguarding') },
        ]} />
        <CreamCard label="SAFEGUARDING" title="Something not right?" body="Report a concern straight to the club safeguarding lead. Every report is logged." cta="Report a Concern" onPress={go('/report-concern')} />
        <Note text="Under-18 spaces are age-banded and separate from adult spaces. There is no private adult-to-child chat." />
      </Page>
    </SafeAreaView>
  );
}
