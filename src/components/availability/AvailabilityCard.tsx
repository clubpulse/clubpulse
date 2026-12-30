'use client';

import { useState, useTransition } from 'react';
import { setAvailability } from '@/lib/actions/availability';
import type { AvailabilityStatus, FixtureWithMyStatus } from '@/lib/types/availability';

import '@/components/phase08c/p8c.css';
const STATUS_BUTTONS: { status: AvailabilityStatus; label: string }[] = [
  { status: 'available', label: 'Available' },
  { status: 'unavailable', label: "Can't make it" },
  { status: 'maybe', label: 'Maybe' },
];

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatTime(timeStr: string | null): string {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'pm' : 'am';
  const h12 = hour % 12 || 12;
  return `${h12}:${m}${ampm}`;
}

const FORMAT_LABELS: Record<string, string> = {
  league: 'League',
  cup: 'Cup',
  friendly: 'Friendly',
  tour: 'Tour',
};

export function AvailabilityCard({ fixture }: { fixture: FixtureWithMyStatus }) {
  const [currentStatus, setCurrentStatus] = useState<AvailabilityStatus>(fixture.my_status);
  const [isPending, startTransition] = useTransition();

  function handleStatus(status: AvailabilityStatus) {
    if (isPending) return;
    const prev = currentStatus;
    setCurrentStatus(status); // optimistic
    startTransition(async () => {
      const result = await setAvailability(fixture.id, status);
      if (!result.success) {
        setCurrentStatus(prev); // rollback
      }
    });
  }

  return (
    <div className="p8c-plate p8c-fixture" style={{ opacity: isPending ? 0.75 : 1 }}>
      <div className="p8c-fixture-head">
        <div>
          <p className="p8c-kind">{FORMAT_LABELS[fixture.format] ?? fixture.format}</p>
          <h3>vs {fixture.opponent}</h3>
        </div>
        <div className="p8c-when">
          {formatDate(fixture.match_date)}
          {fixture.match_time && <small>{formatTime(fixture.match_time)}</small>}
        </div>
      </div>

      {fixture.venue && <p className="p8c-meta">{fixture.venue}</p>}

      {fixture.xi && fixture.xi !== 'pending' && (
        <p role="status" className="p8c-teamnews" data-xi={fixture.xi}>
          {fixture.xi === 'in' ? 'You are in the XI' : fixture.xi === 'twelfth' ? 'You are twelfth man' : 'Team named: you are not in the XI this week'}
        </p>
      )}
      {fixture.xi === 'pending' && <p className="p8c-meta">Team not yet named</p>}

      <div className="p8c-choice" role="group" aria-label="Your availability">
        {STATUS_BUTTONS.map(({ status, label }) => (
          <button key={status} type="button" data-s={status} aria-pressed={currentStatus === status} onClick={() => handleStatus(status)} disabled={isPending}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
