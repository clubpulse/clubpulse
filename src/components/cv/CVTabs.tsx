'use client';

import { useState } from 'react';
import { CVEditForm } from '@/components/cv/CVEditForm';
import { CricketCVCard } from '@/components/cv/CricketCVCard';
import type { FullCricketCV } from '@/lib/types/cricket-cv';
import '@/components/phase09c/p9c.css';

export function CVTabs({ cv }: { cv: FullCricketCV }) {
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [liveCv, setLiveCv] = useState(cv);

  return (
    <div className="p9c">
      <div className="p9c-tabs" role="group" aria-label="Cricket CV view">
        <button type="button" className="p9c-tab" aria-pressed={tab === 'edit'} onClick={() => setTab('edit')}>Edit</button>
        <button type="button" className="p9c-tab" aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>Preview</button>
      </div>

      {tab === 'edit' && (
        <CVEditForm
          cv={liveCv}
          onSaved={() => {
            // Trigger a soft refresh of the preview by nudging state
            setLiveCv((c) => ({ ...c }));
          }}
        />
      )}

      {tab === 'preview' && (
        <div style={{ maxWidth: '1180px', display: 'grid', gap: 12 }}>
          <p className="p9c-muted">This is how your CV appears to anyone you share the link with.</p>
          <CricketCVCard cv={liveCv} isPreview />
        </div>
      )}
    </div>
  );
}
