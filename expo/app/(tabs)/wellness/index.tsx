// Wellness: today's steps, exactly six sections, then the cream "Need to talk to someone?" card. Nothing else.
import { useRouter } from 'expo-router';
import { SECTIONS, SUPPORT_CARD } from '../../../lib/wellnessSections';
import { StepsCard } from '../../../components/StepsCard';
import { useSteps } from '../../../hooks/useSteps';
import { C, CreamCard, List, Page, Section, Title, type Row } from '../../../components/v6/Blocks';

export default function WellnessList() {
  const router = useRouter();
  const steps = useSteps();
  const rows: Row[] = SECTIONS.map((s) => ({
    key: s.key, title: s.title, sub: s.note, color: C.pink, icon: 'chevron-forward-circle-outline',
    onPress: () => router.push(s.route as never),
  }));
  return (
    <Page bar top>
      <Title title="Wellness" />
      <StepsCard steps={steps.steps} source={steps.source} status={steps.status} syncing={steps.syncing} result={steps.result} error={steps.error} onSync={steps.refresh} />
      <Section title="Wellness" />
      <List items={rows} />
      <CreamCard label="SUPPORT" title={SUPPORT_CARD.title} body={SUPPORT_CARD.body} cta={SUPPORT_CARD.button} onPress={() => router.push('/(tabs)/wellness/support' as never)} />
    </Page>
  );
}
