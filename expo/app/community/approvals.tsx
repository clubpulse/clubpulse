// Approvals: for a parent. Two young people have said yes to connecting; each child's verified parent is asked, and
// the connection opens only when each child has a parent who approved. Any parent declining closes it. The same
// decisions as Parent Community on the website, through /api/community/approvals.

import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { CommunityError } from '../../components/CommunityBits';
import { approvalMessage, type ApprovalRequest, type ApprovalState } from '../../lib/community';
import { Btn, EmptyState, LoadingState, Notice, Panel, StatusTag, WsPage } from '../../components/workspaces/Kit';
import { Text, View } from 'react-native';
import { colors } from '../../constants/theme';

export default function ApprovalsScreen() {
  const [items, setItems] = useState<ApprovalRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems((await api<{ approvals: ApprovalRequest[] }>('/api/community/approvals')).approvals); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your approvals.'); setItems([]); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const send = async (a: ApprovalRequest, approve: boolean) => {
    const key = `${a.connectionId}:${a.childId}`;
    setBusy(key); setNotice(null);
    try {
      const r = await api<{ state: ApprovalState }>('/api/community/approvals', { method: 'POST', body: { connectionId: a.connectionId, childId: a.childId, approve } });
      setNotice(approvalMessage(r.state)); setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your answer. Try again.'); }
    setBusy(null);
    load();
  };

  // A tap on the wrong button should not decide something about a child, so each answer is confirmed first
  const ask = (a: ApprovalRequest, approve: boolean) => Alert.alert(
    approve ? 'Approve this connection?' : 'Decline this connection?',
    approve
      ? `${a.childName} and ${a.otherName} will be able to message each other once both young people’s parents have said yes.`
      : `This closes the request. ${a.childName} and ${a.otherName} will not be connected.`,
    [{ text: 'Cancel', style: 'cancel' }, { text: approve ? 'Approve' : 'Decline', style: approve ? 'default' : 'destructive', onPress: () => { void send(a, approve); } }],
  );

  return (
    <WsPage intro="Nothing happens unless you approve. Both young people’s parents are asked, and any parent can say no." onRefresh={load}>
      {error && <CommunityError message={error} onSaved={load} />}
      {notice && <Notice tone="good">{notice}</Notice>}
      {!items && !error && <LoadingState label="Loading your approvals" />}
      {items && items.length === 0 && !error && <EmptyState title="Nothing is waiting for you" />}

      {items?.map((a) => {
        const key = `${a.connectionId}:${a.childId}`;
        return (
          <Panel key={key} accent={a.decided === 'approved' ? 'good' : 'warn'}>
            <Text style={{ fontSize: 16, fontWeight: '700', lineHeight: 22, color: colors.white }}>{a.childName} would like to connect with {a.otherName}</Text>
            {!!a.otherClub && <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>{a.otherName} is from {a.otherClub}.</Text>}
            {a.decided === 'approved' ? (
              <>
                <StatusTag label="You have said yes" tone="good" />
                <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>Waiting for the other young person’s parent.</Text>
              </>
            ) : (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Btn full label="Decline" a11yLabel={`Decline ${a.childName} connecting with ${a.otherName}`} disabled={busy === key} onPress={() => ask(a, false)} /></View>
                <View style={{ flex: 1 }}><Btn full kind="primary" label="Approve" a11yLabel={`Approve ${a.childName} connecting with ${a.otherName}`} disabled={busy === key} onPress={() => ask(a, true)} /></View>
              </View>
            )}
          </Panel>
        );
      })}
    </WsPage>
  );
}
