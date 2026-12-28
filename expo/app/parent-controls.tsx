// Parent: each linked child's consent (Pause, Withdraw, Resume) and Report a concern. A pause or withdrawal takes
// effect at once on the child's account; resuming starts it again.
// Phase 10B: presentation only. The confirmations, the route and the wording of the consequences are unchanged.

import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import type { Child } from '../components/HomeCards';
import { Btn, EmptyState, LoadingState, Notice, Panel, WsPage, Wrap } from '../components/workspaces/Kit';
import { Text } from 'react-native';
import { colors } from '../constants/theme';

type Choice = 'pause' | 'withdraw' | 'resume';
const LABEL: Record<Choice, string> = { pause: 'Pause', withdraw: 'Withdraw', resume: 'Resume' };

export default function ParentControls() {
  const router = useRouter();
  const [kids, setKids] = useState<Child[] | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => { api<{ children?: Child[] }>('/api/home/cards?role=parent').then((r) => setKids(r.children ?? [])).catch((e) => { setKids([]); setNote(e instanceof Error ? e.message : 'Could not load.'); }); }, []);

  const send = async (child: Child, action: Choice) => {
    try {
      const res = await api<{ state: string }>('/api/home/consent', { method: 'POST', body: { child: child.id, action } });
      setNote(`${child.name}: ${res.state === 'active' ? 'active again' : res.state}.`);
    } catch (e) { setNote(e instanceof Error ? e.message : 'Could not save that.'); }
  };
  const ask = (child: Child, action: Choice) => {
    if (action === 'resume') return send(child, action);
    Alert.alert(action === 'pause' ? `Pause ${child.name}?` : `Withdraw consent for ${child.name}?`,
      action === 'pause' ? 'Their account stops until you resume it.' : 'Their account stops. You can give consent again later.',
      [{ text: 'Cancel', style: 'cancel' }, { text: action === 'pause' ? 'Pause' : 'Withdraw', style: 'destructive', onPress: () => send(child, action) }]);
  };

  return (
    <WsPage eyebrow="Parent" title="Consent and safety" intro="You decide what your child can use. Changes apply straight away.">
      {!kids && <LoadingState label="Loading your children" />}
      {kids?.map((k) => (
        <Panel key={k.id}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: colors.white }}>{k.name}</Text>
          <Wrap>
            {(['pause', 'withdraw', 'resume'] as Choice[]).map((a) => <Btn key={a} label={LABEL[a]} kind={a === 'withdraw' ? 'danger' : 'secondary'} onPress={() => ask(k, a)} hint={a === 'resume' ? undefined : 'Asks you to confirm first'} />)}
          </Wrap>
        </Panel>
      ))}
      {kids?.length === 0 && <EmptyState title="No children linked yet" />}
      {!!note && <Notice tone="info">{note}</Notice>}
      <Btn label="Report a concern" onPress={() => router.push('/report-concern' as never)} />
    </WsPage>
  );
}
