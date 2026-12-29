'use client';

import { useState, useCallback } from 'react';
import type { ShiftWithSignups, ShiftRole } from '@/lib/types/volunteer-shifts';
import { SHIFT_ROLE_LABELS, SIGNUP_STATUS_LABELS, formatTime, shiftDurationHours } from '@/lib/types/volunteer-shifts';
import '@/components/phase09c/p9c.css';

interface Props {
  initialShifts: ShiftWithSignups[];
}

export default function ShiftScheduler({ initialShifts }: Props) {
  const [shifts, setShifts] = useState(initialShifts);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<ShiftRole>('general');
  const [shiftDate, setShiftDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [location, setLocation] = useState('');
  const [maxVol, setMaxVol] = useState(2);
  const [bonus, setBonus] = useState(0);
  const [critical, setCritical] = useState(false);
  const [desc, setDesc] = useState('');

  const reload = useCallback(async () => {
    const res = await fetch('/api/club/volunteers/shifts');
    if (res.ok) {
      const data = await res.json();
      setShifts(data.shifts ?? []);
    }
  }, []);

  const handleCreate = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/club/volunteers/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, role, shift_date: shiftDate,
          start_time: startTime, end_time: endTime,
          location: location || undefined,
          max_volunteers: maxVol, scores_bonus: bonus,
          is_critical: critical,
          description: desc || undefined,
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setTitle(''); setDesc(''); setLocation('');
        setShiftDate(''); setStartTime('09:00'); setEndTime('12:00');
        setMaxVol(2); setBonus(0); setCritical(false); setRole('general');
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSignupAction = async (signupId: string, action: 'checkout' | 'no_show' | 'cancel') => {
    setActing(signupId);
    try {
      await fetch('/api/club/volunteers/signups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signupId, action }),
      });
      await reload();
    } finally {
      setActing(null);
    }
  };

  const handleDelete = async (shiftId: string) => {
    if (!confirm('Delete this shift?')) return;
    setActing(shiftId);
    try {
      await fetch(`/api/club/volunteers/shifts?id=${shiftId}`, { method: 'DELETE' });
      await reload();
    } finally {
      setActing(null);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = shifts.filter(s => s.shift_date >= today);
  const past = shifts.filter(s => s.shift_date < today);

  return (
    <section className="p9c">
      <div className="p9c-actions end">
        <button type="button" className="p9c-btn primary" aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New shift'}
        </button>
      </div>

      {showForm && (
        <div className="p9c-plate p9c-pad" style={{ display: 'grid', gap: 14 }}>
          <h3 className="p9c-h2" style={{ margin: 0 }}>Create shift</h3>
          <div className="p9c-form">
            <div className="wide">
              <label className="p9c-label" htmlFor="sh-title">Title</label>
              <input id="sh-title" className="p9c-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Match Day Scoring" />
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-role">Role</label>
              <select id="sh-role" className="p9c-field" value={role} onChange={e => setRole(e.target.value as ShiftRole)}>
                {Object.entries(SHIFT_ROLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-date">Date</label>
              <input id="sh-date" className="p9c-field" type="date" value={shiftDate} onChange={e => setShiftDate(e.target.value)} />
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-start">Start time</label>
              <input id="sh-start" className="p9c-field" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-end">End time</label>
              <input id="sh-end" className="p9c-field" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-loc">Location</label>
              <input id="sh-loc" className="p9c-field" value={location} onChange={e => setLocation(e.target.value)} placeholder="Main Ground" />
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-max">Max volunteers</label>
              <input id="sh-max" className="p9c-field" type="number" min={1} value={maxVol} onChange={e => setMaxVol(Number(e.target.value))} />
            </div>
            <div>
              <label className="p9c-label" htmlFor="sh-bonus">Bonus Scores</label>
              <input id="sh-bonus" className="p9c-field" type="number" min={0} step={50} value={bonus} onChange={e => setBonus(Number(e.target.value))} />
            </div>
            <div>
              <label className="p9c-check"><input type="checkbox" checked={critical} onChange={e => setCritical(e.target.checked)} /> Critical shift</label>
            </div>
            <div className="wide">
              <label className="p9c-label" htmlFor="sh-desc">Description</label>
              <textarea id="sh-desc" className="p9c-field" value={desc} onChange={e => setDesc(e.target.value)} placeholder="Optional details..." />
            </div>
          </div>
          <div className="p9c-actions end">
            <button type="button" className="p9c-btn primary" onClick={handleCreate} disabled={saving || !title || !shiftDate}>
              {saving ? 'Creating...' : 'Create shift'}
            </button>
          </div>
        </div>
      )}

      <h3 className="p9c-h2" style={{ margin: 0 }}>Upcoming shifts ({upcoming.length})</h3>
      {upcoming.length === 0 && <p className="p9c-plate p9c-note">No upcoming shifts scheduled.</p>}
      <ul className="p9c-list">
        {upcoming.map(shift => (
          <ShiftCard
            key={shift.id}
            shift={shift}
            expanded={expanded === shift.id}
            onToggle={() => setExpanded(expanded === shift.id ? null : shift.id)}
            onAction={handleSignupAction}
            onDelete={handleDelete}
            acting={acting}
          />
        ))}
      </ul>

      {past.length > 0 && (
        <>
          <h3 className="p9c-h2" style={{ margin: 0 }}>Past shifts ({past.length})</h3>
          <ul className="p9c-list">
            {past.map(shift => (
              <ShiftCard
                key={shift.id}
                shift={shift}
                expanded={expanded === shift.id}
                onToggle={() => setExpanded(expanded === shift.id ? null : shift.id)}
                onAction={handleSignupAction}
                onDelete={handleDelete}
                acting={acting}
                isPast
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function ShiftCard({
  shift, expanded, onToggle, onAction, onDelete, acting, isPast,
}: {
  shift: ShiftWithSignups;
  expanded: boolean;
  onToggle: () => void;
  onAction: (id: string, action: 'checkout' | 'no_show' | 'cancel') => void;
  onDelete: (id: string) => void;
  acting: string | null;
  isPast?: boolean;
}) {
  const duration = shiftDurationHours(shift.start_time, shift.end_time);
  const fillPercent = shift.max_volunteers > 0
    ? Math.round((shift.signup_count / shift.max_volunteers) * 100)
    : 0;
  const fillColor = fillPercent >= 100 ? '#4ade80' : fillPercent >= 50 ? '#C6FF1A' : '#f87171';

  return (
    <li className="p9c-row" style={{ ['--k' as string]: shift.is_critical ? '#f87171' : 'rgba(255,255,255,0.3)', ['--p9c-fill' as string]: fillColor }}>
      <button type="button" className="p9c-row-btn" aria-expanded={expanded} onClick={onToggle}>
        <span>
          <b>
            {shift.title}
            {shift.is_critical && <span className="p9c-tag" data-k="bad" style={{ marginLeft: 8 }}>Critical</span>}
          </b>
          <small>
            {SHIFT_ROLE_LABELS[shift.role]} · {shift.shift_date} · {formatTime(shift.start_time)}–{formatTime(shift.end_time)} ({duration}h)
            {shift.location ? ` · ${shift.location}` : ''}
            {shift.scores_bonus > 0 ? ` · +${shift.scores_bonus} Scores` : ''}
          </small>
        </span>
        <span className="side">
          <b>{shift.signup_count}/{shift.max_volunteers}</b>
          {shift.spots_remaining} spot{shift.spots_remaining !== 1 ? 's' : ''} left
        </span>
      </button>

      {expanded && (
        <div className="p9c-row-body">
          {shift.description && <p>{shift.description}</p>}

          {shift.signups.length === 0 ? (
            <p className="p9c-muted">No sign-ups yet.</p>
          ) : (
            <div className="p9c-table-wrap" role="region" aria-label="Shifts table" tabIndex={0}>
              <table className="p9c-table">
                <thead>
                  <tr>
                    <th scope="col">Volunteer</th><th scope="col">Status</th>
                    <th scope="col" className="num">Hours</th><th scope="col" className="num">Scores</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shift.signups.map(su => {
                    const canCheckout = ['signed_up', 'confirmed', 'checked_in'].includes(su.status);
                    const canNoShow = ['signed_up', 'confirmed'].includes(su.status);
                    const isActing = acting === su.id;
                    return (
                      <tr key={su.id}>
                        <td className="name">{su.user_name}</td>
                        <td>
                          <span className="p9c-tag" data-k={su.status === 'completed' ? 'ok' : su.status === 'no_show' ? 'bad' : 'neutral'}>
                            {SIGNUP_STATUS_LABELS[su.status]}
                          </span>
                        </td>
                        <td className="num">{su.hours_logged != null ? `${su.hours_logged}h` : '—'}</td>
                        <td className="num">{su.scores_earned > 0 ? `+${su.scores_earned}` : '—'}</td>
                        <td>
                          <div className="p9c-actions">
                            {canCheckout && (
                              <button type="button" className="p9c-btn sm ok" disabled={isActing} onClick={() => onAction(su.id, 'checkout')}>Complete</button>
                            )}
                            {canNoShow && (
                              <button type="button" className="p9c-btn sm danger" disabled={isActing} onClick={() => onAction(su.id, 'no_show')}>No show</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!isPast && (
            <div className="p9c-actions end">
              <button type="button" className="p9c-btn sm danger" disabled={acting === shift.id} onClick={() => onDelete(shift.id)}>Delete shift</button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
