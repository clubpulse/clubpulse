// Wellness: exactly six sections, then the cream "Need to talk to someone?" card. Nothing else.
import { useRouter } from 'expo-router';
import { SECTIONS, SUPPORT_CARD } from '../../../lib/wellnessSections';
import { C, CreamCard, List, Page, Section, Title, type Row } from '../../../components/v6/Blocks';

export default function WellnessList() {
  const router = useRouter();
  const rows: Row[] = SECTIONS.map((s) => ({
    key: s.key, title: s.title, sub: s.note, color: C.pink, icon: 'chevron-forward-circle-outline',
    onPress: () => router.push(s.route as never),
  }));
  return (
    <Page bar top>
      <Title title="Wellness" />
      <Section title="Wellness" />
      <List items={rows} />
      <CreamCard label="SUPPORT" title={SUPPORT_CARD.title} body={SUPPORT_CARD.body} cta={SUPPORT_CARD.button} onPress={() => router.push('/(tabs)/wellness/support' as never)} />
    </Page>
  );
}
