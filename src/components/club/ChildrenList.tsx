'use client';

import { useState } from 'react';
import type { ChildWithConsents, ConsentType } from '@/lib/types/parent';
import { CONSENT_LABELS, computeAge } from '@/lib/types/parent';
import '@/components/phase10c/p10c.css';
import { linkChildAccountAction, unlinkChildAccountAction } from '@/lib/actions/child-link';

interface Props {
  initialChildren: ChildWithConsents[];
}

const ALL_CONSENT_TYPES: ConsentType[] = [
  'general_participation', 'photo_video', 'data_processing',
  'medical_treatment', 'travel', 'social_media', 'coaching_observation',
];

export default function ChildrenList({ initialChildren }: Props) {
  const [children] = useState(initialChildren);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Record<string, string>>({});

  const runLink = async (childId: string, run: () => Promise<{ success: boolean; error?: string; message?: string }>) => {
    setBusy(childId);
    try {
      const r = await run();
      setNotice((n) => ({ ...n, [childId]: r.success ? (r.message ?? 'Done.') : (r.error ?? 'Could not do that.') }));
      if (r.success) window.location.reload();
    } finally { setBusy(null); }
  };

  const handleVerifyLink = async (linkId: string) => {
    setVerifying(linkId);
    try {
      await fetch('/api/club/children', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkId }),
      });
      window.location.reload();
    } finally {
      setVerifying(null);
    }
  };

  return (
    <div className="p10c">
      <header style={{ display: 'grid', gap: 8, paddingBottom: 16, borderBottom: '1px solid rgba(16,18,17,0.12)' }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#10251E' }}>Safeguarding</p>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', textTransform: 'uppercase', color: '#101211' }}>Registered children ({children.length})</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: '#3d4440' }}>Pending and completed consent stay separate. Open a child to see each decision.</p>
      </header>
      {children.length === 0 && <p className="p10c-plate p10c-note">No children registered yet.</p>}

      <ul className="p10c-list">
      {children.map(child => {
        const age = computeAge(child.date_of_birth);
        const consentMap = new Map(child.consents.map(c => [c.consent_type, c.action]));
        const grantedCount = child.consents.filter(c => c.action === 'granted').length;
        const isExpanded = expanded === child.id;

        return (
          <li key={child.id} className="p10c-plate p10c-pad">
            <div
              className="p10c-row-btn" role="button" tabIndex={0} aria-expanded={isExpanded}
              onClick={() => setExpanded(isExpanded ? null : child.id)}
              onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setExpanded(isExpanded ? null : child.id); } }}
            >
              <div>
                <div style={{ fontWeight: 700, color: '#101211', fontSize: 15 }}>
                  {child.first_name} {child.last_name}
                  <span className="p10c-muted" style={{ marginLeft: 8, display: 'inline' }}>Age {age}</span>
                </div>
                <div className="p10c-muted">
                  {child.links.length} parent/guardian · {grantedCount}/{ALL_CONSENT_TYPES.length} consents
                  {' · '}
                  <span className="p10c-consent-state" data-state={grantedCount === ALL_CONSENT_TYPES.length ? 'complete' : 'pending'}>
                    {grantedCount === ALL_CONSENT_TYPES.length ? 'Consents complete' : 'Decisions needed'}
                  </span>
                </div>
              </div>
              <span className="p10c-tag">{isExpanded ? 'Hide' : 'Show'}</span>
            </div>

            {isExpanded && (
              <div className="p10c-expand">
                {/* Parent/Guardian links */}
                <div className="p10c-sub">
                  <p className="p10c-kicker">Parents / Guardians</p>
                  {child.links.map(link => (
                    <div key={link.id} className="p10c-row" style={{ ['--k' as string]: link.verified_at ? '#4ade80' : '#fbbf24' }}>
                      <div>
                        <b>{link.parent_name}</b>
                        <small>{link.relationship}{link.is_primary ? ' · Primary' : ''}</small>
                      </div>
                      <div>
                        {link.verified_at ? (
                          <span className="p10c-tag" data-kind="ok">Verified</span>
                        ) : (
                          <button
                            type="button"
                            className="p10c-btn sm ok"
                            disabled={verifying === link.id}
                            onClick={(e) => { e.stopPropagation(); handleVerifyLink(link.id); }}
                          >Verify</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* The child's own account, which makes them a junior in the Community */}
                <div className="p10c-sub">
                  <p className="p10c-kicker">Community account</p>
                  {child.linked_account ? (
                    <div className="p10c-row" style={{ ['--k' as string]: '#C6FF1A' }}>
                      <div><b>{child.linked_account.name}</b><small>{child.linked_account.email}</small></div>
                      <button type="button" className="p10c-btn sm danger" disabled={busy === child.id}
                        onClick={(e) => { e.stopPropagation(); if (window.confirm('Unlink this account? Their parents will no longer be told about new connections.')) runLink(child.id, () => unlinkChildAccountAction(child.id)); }}>Unlink</button>
                    </div>
                  ) : (
                    <div className="p10c-actions">
                      <input type="email" className="p10c-field" placeholder="Email the child signed up with" aria-label="Email the child signed up with" value={emails[child.id] ?? ''}
                        onChange={(e) => setEmails((m) => ({ ...m, [child.id]: e.target.value }))} onClick={(e) => e.stopPropagation()}
                        style={{ flex: 1, minWidth: 220, width: 'auto' }} />
                      <button type="button" className="p10c-btn sm ok" disabled={busy === child.id || !(emails[child.id] ?? '').includes('@')}
                        onClick={(e) => { e.stopPropagation(); runLink(child.id, () => linkChildAccountAction(child.id, emails[child.id] ?? '')); }}>Link account</button>
                    </div>
                  )}
                  {notice[child.id] && <p className="p10c-muted" role="status">{notice[child.id]}</p>}
                </div>

                {/* Consent status */}
                <div className="p10c-sub">
                  <p className="p10c-kicker">Consent Status</p>
                  <div className="p10c-consents">
                    {ALL_CONSENT_TYPES.map(ct => {
                      const state = consentMap.get(ct);
                      const stateLabel = state === 'granted' ? 'Granted' : state === 'withdrawn' ? 'Withdrawn' : 'Not recorded';
                      return (
                        <div key={ct} className="p10c-consent" data-state={state ?? 'none'}>
                          <span>{CONSENT_LABELS[ct]}</span>
                          <b>{stateLabel}</b>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Emergency contact */}
                {child.emergency_contact_name && (
                  <p className="p10c-muted">
                    Emergency: {child.emergency_contact_name}
                    {child.emergency_contact_phone ? ` · ${child.emergency_contact_phone}` : ''}
                  </p>
                )}
              </div>
            )}
          </li>
        );
      })}
      </ul>
    </div>
  );
}
