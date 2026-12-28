// Club admin: the safeguarding queue. Open concerns in your clubs; move each one along.
// Phase 10B: presentation only. The route, the status moves and the copy about who sees this are unchanged.

import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Btn, EmptyState, ErrorState, LoadingState, Notice, Panel, StatusTag, WsPage, Wrap, type Tone } from '../components/workspaces/Kit';
import { Text } from 'react-native';
import { colors, tabularNums } from '../constants/theme';

type Incident = { id: string; category: string; severity: string; status: string; description: string; created_at: string };
const LABEL: Record<string, string> = { welfare_concern: 'Welfare', bullying: 'Bullying', discrimination: 'Discrimination', code_of_conduct: 'Behaviour', injury: 'Injury', other: 'Other' };
const NEXT: Array<[string, string]> = [['under_review', 'Under review'], ['escalated', 'Escalate'], ['resolved', 'Resolved'], ['closed', 'Close']];
const serious = (sev: string) => sev === 'medium' || sev === 'high' || sev === 'critical';

export default function SafeguardingQueue() {
  const [items, setItems] = useState<Incident[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setItems((await api<{ incidents: Incident[] }>('/api/safeguarding/queue')).incidents); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load the queue.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const move = async (id: string, status: string) => {
    try { await api('/api/safeguarding/queue', { method: 'PATCH', body: { id, status } }); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save that.'); }
  };

  return (
    <WsPage eyebrow="Club admin" title="Safeguarding queue" intro="Concerns sent by parents, coaches and members. Only club admins see this." onRefresh={load}>
      {!items && !error && <LoadingState label="Loading the queue" />}
      {!!error && !items && <ErrorState message={error} onRetry={load} />}
      {!!error && !!items && <Notice tone="bad">{error}</Notice>}
      {items?.length === 0 && <EmptyState title="Nothing open" body="New concerns appear here." />}
      {items?.map((i) => {
        const tone: Tone = serious(i.severity) ? 'bad' : 'warn';
        return (
          <Panel key={i.id} accent={tone}>
            <StatusTag label={`${LABEL[i.category] ?? i.category} · ${i.status.replace('_', ' ')}`} tone={tone} />
            <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', ...tabularNums }}>{i.created_at.slice(0, 10)} · {i.severity}</Text>
            <Text style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>{i.description}</Text>
            <Wrap>
              {NEXT.filter(([s]) => s !== i.status).map(([s, label]) => <Btn key={s} label={label} onPress={() => move(i.id, s)} />)}
            </Wrap>
          </Panel>
        );
      })}
    </WsPage>
  );
}
