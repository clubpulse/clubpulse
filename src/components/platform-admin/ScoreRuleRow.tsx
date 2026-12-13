'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Rule = { source: string; label: string; description: string; category: string; amount: number; countsToCap: boolean };

export function ScoreRuleRow({ rule }: { rule: Rule }) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(rule.amount));
  const [cap, setCap] = useState(rule.countsToCap);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const dirty = Number(amount) !== rule.amount || cap !== rule.countsToCap;
  async function save() {
    setState('saving');
    const res = await fetch('/api/admin/scores-rules', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: rule.source, defaultAmount: Number(amount), countsToCap: cap }) });
    setState(res.ok ? 'saved' : 'error');
    if (res.ok) router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
      <div className="min-w-[220px] flex-1">
        <b className="text-white">{rule.label}</b> <span className="text-xs uppercase text-neutral-500">{rule.category}</span>
        <p className="mt-1 text-sm text-neutral-400">{rule.description}</p>
      </div>
      <label className="grid gap-1 text-xs font-semibold uppercase text-neutral-400">Scores
        <input type="number" min={0} value={amount} onChange={(e) => { setAmount(e.target.value); setState('idle'); }} className="min-h-[44px] w-28 rounded-lg border border-neutral-700 bg-black px-3 text-white" />
      </label>
      <label className="flex min-h-[44px] items-center gap-2 text-sm text-neutral-300"><input type="checkbox" checked={cap} onChange={(e) => { setCap(e.target.checked); setState('idle'); }} className="h-5 w-5" /> Counts to daily cap</label>
      <button type="button" disabled={!dirty || state === 'saving'} onClick={save} className="min-h-[44px] rounded-lg bg-[#C6FF1A] px-4 text-sm font-semibold text-[#0A1024] disabled:opacity-40">{state === 'saving' ? 'Saving' : 'Save'}</button>
      {state === 'saved' ? <span className="text-sm text-[#C6FF1A]">Saved</span> : null}
      {state === 'error' ? <span role="alert" className="text-sm text-red-300">Could not save</span> : null}
    </div>
  );
}
