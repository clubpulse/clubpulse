// Coach Messages (V6 app dashboard: Messages tab). A coach sees native chat threads with their students; the other roles keep
// the website's Messages page. Presentation only: threads come from /api/coach/threads, and a thread opens in the existing
// coach-chat screen, so the DBS rule for under-18s is still enforced by the server.

import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { useRoles } from '../../hooks/useRoles';
import { useViewRole } from '../../hooks/useViewRole';
import { HubScreen } from '../../components/HubScreen';
import { HubLanding } from '../../components/v6/HubLanding';
import { LogoLoader } from '../../components/LogoLoader';
import { C, Button, Chips, InfoCard, List, Note, Page, Title, type Row } from '../../components/v6/Blocks';
import { COACH_CHAT_ENABLED } from '../../constants/features';

type Thread = { id: string; name: string; junior: boolean; body: string; at: string; mine: boolean };
type Which = 'all' | 'direct' | 'parent';

function CoachMessages() {
  const router = useRouter();
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [error, setError] = useState('');
  const [which, setWhich] = useState<Which>('all');
  const load = useCallback(async () => {
    try { setThreads(((await api('/api/coach/threads')) as { threads: Thread[] }).threads); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your messages.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = (threads ?? []).filter((t) => which === 'all' || (which === 'parent' ? t.junior : !t.junior));
  const rows: Row[] = shown.map((t) => ({
    key: t.id, title: t.name, sub: `${t.mine ? 'You: ' : ''}${t.body}`, color: t.junior ? C.cream : C.lime, icon: 'chatbubble-outline',
    tag: t.junior ? 'Via parent' : undefined, tagColor: C.cream,
    onPress: () => router.push({ pathname: '/coach-chat', params: { with: t.id, name: t.name } } as never),
  }));

  return (
    <Page bar top onRefresh={load}>
      <Title title="Messages" />
      {!threads && !error && <View style={{ paddingVertical: 48 }}><LogoLoader size="large" /></View>}
      {!!error && (
        <>
          <InfoCard label="COULD NOT LOAD" text="Your messages did not load." sub={error} color={C.pinkB} />
          <Button text="Try again" onPress={load} />
        </>
      )}
      {threads && (
        <>
          <Chips<Which> value={which} onChange={setWhich} items={[['all', 'All'], ['direct', 'Direct'], ['parent', 'Via Parent (U-18)']]} />
          {rows.length > 0 ? <List items={rows} /> : <InfoCard label="NO MESSAGES" text="Start a chat from a student in the Students tab." color={C.lime} bg={C.card} border={C.line} />}
          <Note text="Under-18s are messaged through a parent or guardian, and only once your DBS check is verified." />
        </>
      )}
    </Page>
  );
}

export default function Tab() {
  const { active } = useRoles();
  const { role } = useViewRole(active);
  // Until coach chat is switched on, a coach keeps the website's alerts and approvals page, as before
  if (role === 'coach' && COACH_CHAT_ENABLED) return <CoachMessages />;
  return role === 'parent' ? <HubLanding tab="messages" /> : <HubScreen tab="messages" />;
}
