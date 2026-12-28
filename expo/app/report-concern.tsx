// Report a concern: a parent, coach or member tells the club's safeguarding lead. A parent can name one of their children.
// Phase 10B: presentation only. The categories, the 10-character minimum, the route and the wording are unchanged.

import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Child } from '../components/HomeCards';
import { Btn, Chip, Field, Notice, WsPage, Wrap, SectionLabel } from '../components/workspaces/Kit';

const CATEGORIES: Array<[string, string]> = [
  ['welfare_concern', 'Welfare'], ['bullying', 'Bullying'], ['discrimination', 'Discrimination'],
  ['code_of_conduct', 'Behaviour'], ['injury', 'Injury'], ['other', 'Something else'],
];

export default function ReportConcern() {
  const [category, setCategory] = useState('welfare_concern');
  const [text, setText] = useState('');
  const [kids, setKids] = useState<Child[]>([]);
  const [child, setChild] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [note, setNote] = useState('');
  useEffect(() => { api<{ children?: Child[] }>('/api/home/cards?role=parent').then((r) => setKids(r.children ?? [])).catch(() => setKids([])); }, []);

  const send = async () => {
    setState('busy'); setNote('');
    try { await api('/api/safeguarding/report', { method: 'POST', body: { category, description: text, ...(child ? { child } : {}) } }); setState('sent'); }
    catch (e) { setState('idle'); setNote(e instanceof Error ? e.message : 'Could not send that.'); }
  };

  if (state === 'sent') {
    return (
      <WsPage eyebrow="Safeguarding" title="Thank you">
        <Notice tone="good" title="Your concern has gone to the safeguarding lead.">If a child is in immediate danger, call 999.</Notice>
      </WsPage>
    );
  }
  return (
    <WsPage eyebrow="Safeguarding" title="Report a concern" intro="This goes to your club's safeguarding lead. If a child is in immediate danger, call 999.">
      <SectionLabel>What is this about</SectionLabel>
      <Wrap>
        {CATEGORIES.map(([k, label]) => <Chip key={k} label={label} selected={category === k} tone="bad" onPress={() => setCategory(k)} />)}
      </Wrap>
      {kids.length > 0 && (
        <>
          <SectionLabel>About one of your children? (optional)</SectionLabel>
          <Wrap>
            {kids.map((k) => <Chip key={k.id} label={k.name} selected={child === k.id} tone="neutral" onPress={() => setChild(child === k.id ? null : k.id)} />)}
          </Wrap>
        </>
      )}
      <Field label="What happened?" value={text} onChangeText={setText} multiline maxLength={2000} placeholder="What happened?" />
      {!!note && <Notice tone="bad">{note}</Notice>}
      <Btn label="Send to safeguarding lead" kind="danger" full onPress={send} busy={state === 'busy'} disabled={text.trim().length < 10} />
    </WsPage>
  );
}
