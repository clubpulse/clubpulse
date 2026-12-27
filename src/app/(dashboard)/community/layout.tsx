import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { Shield } from 'lucide-react';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { communityOpen, getViewer, juniorsOpen, JUNIORS_OFF } from '@/lib/community/service';
import { DobForm } from '@/components/community/DobForm';
import { JuniorHold } from '@/components/community/JuniorHold';
import { getAudience } from '@/lib/nav/audience';
import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';

const SAFEGUARDING = 'Worried about something? Use “Report a concern” on any post, profile or message, and the SHIFTUP team will look at it. If a child is in immediate danger, call 999.';

// The Community is closed to anyone whose age is not known, and to under-18s with no verified parent. The service
// layer refuses them as well; this is what they see instead of an empty screen.
// While the juniors switch is off, a direct visit (the tab, Feed, or Net Challenges) shows a short explainer.
export default function CommunityLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppRouteSkeleton />}>
      <CommunityReady>{children}</CommunityReady>
    </Suspense>
  );
}

export async function CommunityReady({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [audience, viewer] = await Promise.all([
    getAudience(user.id),
    communityOpen() ? getViewer(createAdminClient(), user.id) : Promise.resolve(null),
  ]);
  if (audience.junior && !juniorsOpen()) return <JuniorHold />;
  if (!communityOpen() || !viewer) return <>{children}</>;
  if (!viewer.hold) return (
    <>
      {children}
      <p className="inbox-note">
        <Shield size={16} strokeWidth={1.8} aria-hidden />
        <span>{SAFEGUARDING}</span>
      </p>
    </>
  );

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 28 }}>{viewer.hold === JUNIORS_OFF ? 'Not open to under-18s yet' : viewer.status === 'needs_dob' ? 'One thing before you start' : 'Almost there'}</h1>
      <p style={{ margin: 0 }}>{viewer.hold}</p>
      {viewer.status === 'needs_dob' && (
        <>
          <p style={{ margin: 0, opacity: 0.8 }}>Under-18s have extra protections, so we need to know. It is saved once and kept private.</p>
          <DobForm />
        </>
      )}
    </div>
  );
}
