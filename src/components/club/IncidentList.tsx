'use client';

import { useState } from 'react';
import type { SafeguardingIncident, IncidentSeverity, IncidentStatus, IncidentCategory } from '@/lib/types/parent';
import { SEVERITY_LABELS, STATUS_LABELS, CATEGORY_LABELS } from '@/lib/types/parent';
import '@/components/phase09c/p9c.css';

interface Props {
  initialIncidents: SafeguardingIncident[];
}

const SEVERITY_COLORS: Record<IncidentSeverity, string> = {
  low: 'rgba(255,255,255,0.5)',
  medium: '#fbbf24',
  high: '#fb923c',
  critical: '#f87171',
};

export default function IncidentList({ initialIncidents }: Props) {
  const [incidents, setIncidents] = useState(initialIncidents);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  // Form state
  const [category, setCategory] = useState<IncidentCategory>('welfare_concern');
  const [severity, setSeverity] = useState<IncidentSeverity>('low');
  const [description, setDescription] = useState('');

  const reload = async () => {
    const res = await fetch('/api/club/safeguarding');
    if (res.ok) {
      const data = await res.json();
      setIncidents(data.incidents ?? []);
    }
  };

  const handleReport = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/club/safeguarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, severity, description }),
      });
      if (res.ok) {
        setShowForm(false);
        setDescription('');
        setCategory('welfare_concern');
        setSeverity('low');
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (incidentId: string, status: IncidentStatus) => {
    setUpdating(incidentId);
    try {
      await fetch('/api/club/safeguarding', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentId,
          status,
          ...(status === 'resolved' ? { resolved_at: new Date().toISOString() } : {}),
        }),
      });
      await reload();
    } finally {
      setUpdating(null);
    }
  };

  const open = incidents.filter(i => ['reported', 'under_review', 'escalated'].includes(i.status));
  const closed = incidents.filter(i => ['resolved', 'closed'].includes(i.status));

  return (
    <section className="p9c">
      <div className="p9c-section-title">
        <h3 className="p9c-h2" style={{ margin: 0 }}>Safeguarding incidents</h3>
        <button type="button" className="p9c-btn primary" aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Report incident'}
        </button>
      </div>

      {showForm && (
        <div className="p9c-plate p9c-pad" style={{ display: 'grid', gap: 14 }}>
          <div className="p9c-form">
            <div>
              <label className="p9c-label" htmlFor="inc-category">Category</label>
              <select id="inc-category" className="p9c-field" value={category} onChange={e => setCategory(e.target.value as IncidentCategory)}>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="p9c-label" htmlFor="inc-severity">Severity</label>
              <select id="inc-severity" className="p9c-field" value={severity} onChange={e => setSeverity(e.target.value as IncidentSeverity)}>
                {Object.entries(SEVERITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="wide">
              <label className="p9c-label" htmlFor="inc-desc">Description</label>
              <textarea
                id="inc-desc"
                className="p9c-field"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe the concern in detail..."
              />
            </div>
          </div>
          <div className="p9c-actions end">
            <button type="button" className="p9c-btn primary" onClick={handleReport} disabled={saving || !description}>
              {saving ? 'Submitting...' : 'Submit report'}
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gap: 10 }}>
        <h4 className="p9c-h2" style={{ margin: 0 }}>Open ({open.length})</h4>
        {open.length === 0 && <p className="p9c-plate p9c-note">No open incidents.</p>}
        <ul className="p9c-list">
          {open.map(inc => (
            <IncidentCard
              key={inc.id}
              incident={inc}
              expanded={expanded === inc.id}
              onToggle={() => setExpanded(expanded === inc.id ? null : inc.id)}
              onStatusUpdate={handleStatusUpdate}
              isUpdating={updating === inc.id}
            />
          ))}
        </ul>
      </div>

      {closed.length > 0 && (
        <div style={{ display: 'grid', gap: 10 }}>
          <h4 className="p9c-h2" style={{ margin: 0 }}>Resolved ({closed.length})</h4>
          <ul className="p9c-list">
            {closed.map(inc => (
              <IncidentCard
                key={inc.id}
                incident={inc}
                expanded={expanded === inc.id}
                onToggle={() => setExpanded(expanded === inc.id ? null : inc.id)}
                onStatusUpdate={handleStatusUpdate}
                isUpdating={updating === inc.id}
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function IncidentCard({
  incident, expanded, onToggle, onStatusUpdate, isUpdating,
}: {
  incident: SafeguardingIncident;
  expanded: boolean;
  onToggle: () => void;
  onStatusUpdate: (id: string, status: IncidentStatus) => void;
  isUpdating: boolean;
}) {
  return (
    <li className="p9c-row" style={{ ['--k' as string]: SEVERITY_COLORS[incident.severity] }}>
      <button type="button" className="p9c-row-btn" aria-expanded={expanded} onClick={onToggle}>
        <span>
          <b>
            {CATEGORY_LABELS[incident.category]}
            {incident.is_confidential && <span className="p9c-tag" data-k="bad" style={{ marginLeft: 8 }}>Confidential</span>}
          </b>
          <small>
            {SEVERITY_LABELS[incident.severity]} · {STATUS_LABELS[incident.status]} · {new Date(incident.created_at).toLocaleDateString('en-GB')}
          </small>
        </span>
        <span className="side">{expanded ? 'Hide' : 'Show'}</span>
      </button>

      {expanded && (
        <div className="p9c-row-body">
          <p>{incident.description}</p>
          {(incident.actions_taken || incident.outcome) && (
            <dl className="p9c-dl">
              {incident.actions_taken && (<><dt>Actions taken</dt><dd>{incident.actions_taken}</dd></>)}
              {incident.outcome && (<><dt>Outcome</dt><dd>{incident.outcome}</dd></>)}
            </dl>
          )}

          {!['resolved', 'closed'].includes(incident.status) && (
            <div className="p9c-actions">
              {incident.status === 'reported' && (
                <button type="button" className="p9c-btn sm" disabled={isUpdating} onClick={() => onStatusUpdate(incident.id, 'under_review')}>Review</button>
              )}
              {['reported', 'under_review'].includes(incident.status) && (
                <button type="button" className="p9c-btn sm danger" disabled={isUpdating} onClick={() => onStatusUpdate(incident.id, 'escalated')}>Escalate</button>
              )}
              <button type="button" className="p9c-btn sm ok" disabled={isUpdating} onClick={() => onStatusUpdate(incident.id, 'resolved')}>Resolve</button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
