'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';

const btn = 'inline-flex min-h-[40px] items-center justify-center rounded-lg px-3.5 text-sm font-semibold transition disabled:opacity-50';

/** POSTs JSON to an admin API route, then refreshes the page. Asks first when `confirm` is set. */
export function ActionButton({ url, body, label, confirm, tone = 'primary' }: { url: string; body: Record<string, unknown>; label: string; confirm?: string; tone?: 'primary' | 'ghost' | 'danger' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true); setErr('');
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) { const j = await res.json().catch(() => ({})); setErr(j.error ?? 'Failed'); return; }
    router.refresh();
  }
  const cls = tone === 'primary' ? 'bg-[#C6FF1A] text-[#0A1024]' : tone === 'danger' ? 'bg-[#D0112B] text-white' : 'border border-neutral-700 text-neutral-200 hover:bg-white/5';
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" disabled={busy} onClick={go} className={`${btn} ${cls}`}>{busy ? 'Working' : label}</button>
      {err ? <span role="alert" className="text-xs text-red-300">{err}</span> : null}
    </span>
  );
}

/** A small form that POSTs its fields as JSON. `numbers` names the fields to send as numbers. */
export function AdminForm({ url, action, children, submit, numbers = [], pounds = [] }: { url: string; action?: string; children: ReactNode; submit: string; numbers?: string[]; pounds?: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data: Record<string, unknown> = Object.fromEntries(new FormData(form).entries());
    for (const n of numbers) if (data[n] !== undefined && data[n] !== '') data[n] = Number(data[n]);
    for (const n of pounds) if (data[n] !== undefined && data[n] !== '') data[n] = Math.round(Number(data[n]) * 100);
    if (action) data.action = action;
    setBusy(true); setErr('');
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    setBusy(false);
    if (!res.ok) { const j = await res.json().catch(() => ({})); setErr(j.error ?? 'Failed'); return; }
    form.reset(); router.refresh();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-2xl border border-neutral-800 bg-neutral-950 p-5 sm:grid-cols-2">
      {children}
      <div className="sm:col-span-2 flex items-center gap-3">
        <button type="submit" disabled={busy} className={`${btn} bg-[#C6FF1A] text-[#0A1024]`}>{busy ? 'Saving' : submit}</button>
        {err ? <span role="alert" className="text-sm text-red-300">{err}</span> : null}
      </div>
    </form>
  );
}

export function Field({ label, name, type = 'text', placeholder, required = true, step, defaultValue }: { label: string; name: string; type?: string; placeholder?: string; required?: boolean; step?: string; defaultValue?: string | number }) {
  return (
    <label className="grid gap-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">{label}
      <input name={name} type={type} step={step} required={required} placeholder={placeholder} defaultValue={defaultValue} className="min-h-[44px] rounded-lg border border-neutral-700 bg-black px-3 text-sm font-normal normal-case tracking-normal text-white" />
    </label>
  );
}
