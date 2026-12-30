'use client';

import { useState, useTransition } from 'react';
import { confirmXI, type SelectionRow } from '@/lib/actions/xi-selection';
import type { AvailabilityStatus } from '@/lib/types/availability';
import { MAX_XI } from '@/lib/xi-selection/logic';
import '@/components/phase08c/p8c.css';

const FORMAT_LABELS: Record<string, string> = { league: 'League', cup: 'Cup', friendly: 'Friendly', tour: 'Tour' };
const DOT: Record<AvailabilityStatus, { bg: string; label: string; short: string }> = {
  available: { bg: '#4ade80', label: 'Available', short: 'Yes' },
  maybe: { bg: '#fbbf24', label: 'Maybe', short: 'Maybe' },
  unknown: { bg: 'rgba(255,255,255,0.35)', label: 'No response', short: 'No reply' },
  unavailable: { bg: '#f87171', label: 'Unavailable', short: 'No' },
};
const ORDER: Record<AvailabilityStatus, number> = { available: 0, maybe: 1, unknown: 2, unavailable: 3 };

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** One fixture: tap players to pick the XI, optionally a twelfth man, then confirm. */
export function XISelector({ row }: { row: SelectionRow }) {
  const [picked, setPicked] = useState<string[]>(row.selection?.selected_players ?? []);
  const [twelfth, setTwelfth] = useState<string | null>(row.selection?.twelfth_man ?? null);
  const [notes, setNotes] = useState(row.selection?.notes ?? '');
  const [saved, setSaved] = useState<boolean>(!!row.selection);
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const byId = new Map(row.players.map((p) => [p.user_id, p]));
  const sorted = row.players.slice().sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.display_name.localeCompare(b.display_name));
  const name = (id: string) => byId.get(id)?.display_name ?? 'Unknown';

  function toggle(id: string) {
    setSaved(false);
    setMessage(null);
    if (picked.includes(id)) {
      setPicked(picked.filter((x) => x !== id));
    } else {
      if (picked.length >= MAX_XI) {
        setMessage({ kind: 'err', text: `The XI is full (${MAX_XI}). Remove someone first.` });
        return;
      }
      if (twelfth === id) setTwelfth(null);
      setPicked([...picked, id]);
    }
  }

  function confirm() {
    setMessage(null);
    startTransition(async () => {
      const res = await confirmXI({ fixtureId: row.id, players: picked, twelfthMan: twelfth, notes });
      if (!res.success) {
        setMessage({ kind: 'err', text: res.error ?? 'Could not save the XI.' });
        return;
      }
      setSaved(true);
      setMessage(
        res.warnings && res.warnings.length > 0
          ? { kind: 'warn', text: `Saved. ${res.warnings.join(' ')}` }
          : { kind: 'ok', text: 'XI confirmed. Players can now see it.' },
      );
    });
  }

  const benchChoices = sorted.filter((p) => !picked.includes(p.user_id) && p.status !== 'unavailable');

  return (
    <div className="p8c-plate" style={{ overflow: 'hidden' }}>
      <div className="p8c-squad-head">
        <div>
          <p className="p8c-kind">{FORMAT_LABELS[row.format] ?? row.format}</p>
          <h2 className="p8c-h2" style={{ margin: '2px 0 0', fontSize: 18 }}>vs {row.opponent}</h2>
          <p className="p8c-meta" style={{ marginTop: 2 }}>{formatDate(row.match_date)}{row.venue ? ` · ${row.venue}` : ''}</p>
        </div>
        <div className="p8c-counts">
          <div>{row.counts.available} available · {row.counts.maybe} maybe · {row.counts.unavailable} unavailable · {row.counts.unknown} no reply</div>
          <b style={{ color: picked.length === MAX_XI ? '#10251E' : '#101211' }}>XI {picked.length}/{MAX_XI}{saved ? ' · confirmed' : ''}</b>
        </div>
      </div>

      <div className="p8c-pool">
        {sorted.map((p) => {
          const on = picked.includes(p.user_id);
          const dot = DOT[p.status];
          return (
            <button
              key={p.user_id}
              type="button"
              className="p8c-pick"
              onClick={() => toggle(p.user_id)}
              aria-pressed={on}
              data-unavail={p.status === 'unavailable'}
              title={`${p.display_name}: ${dot.label}`}
              style={{ ['--d' as string]: dot.bg }}
            >
              <span className="nm">{on ? 'In · ' : ''}{p.display_name}</span>
              <small>{dot.short}</small>
            </button>
          );
        })}
      </div>

      <div className="p8c-squad-foot">
        <label>
          Twelfth man
          <select
            className="p8c-field"
            value={twelfth ?? ''}
            onChange={(e) => { setTwelfth(e.target.value || null); setSaved(false); setMessage(null); }}
          >
            <option value="">None</option>
            {twelfth && !benchChoices.some((p) => p.user_id === twelfth) && <option value={twelfth}>{name(twelfth)}</option>}
            {benchChoices.map((p) => <option key={p.user_id} value={p.user_id}>{p.display_name}</option>)}
          </select>
        </label>
        <input
          className="p8c-field"
          value={notes}
          onChange={(e) => { setNotes(e.target.value); setSaved(false); }}
          placeholder="Note for the team (optional), e.g. meet at 12:00"
          maxLength={200}
          aria-label="Note for the team"
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="p8c-btn primary" onClick={confirm} disabled={pending || picked.length === 0}>
            {pending ? 'Saving…' : row.selection || saved ? 'Update XI' : 'Confirm XI'}
          </button>
          {message && <span role="status" className="p8c-status" data-kind={message.kind}>{message.text}</span>}
        </div>
        {saved && picked.length > 0 && (
          <p className="p8c-meta" style={{ lineHeight: 1.5 }}>
            <strong style={{ color: '#fff' }}>XI:</strong> {picked.map(name).join(', ')}
            {twelfth ? <> · <strong style={{ color: '#fff' }}>12th:</strong> {name(twelfth)}</> : null}
          </p>
        )}
      </div>
    </div>
  );
}
