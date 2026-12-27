import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { ensureProfile, getCurrentUser } from '@/lib/auth/server';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';

// Signed-out visitors get the public landing with no shell. Signed-in visitors share the same chrome as the rest of
// the app. The session lookup sits behind Suspense so a click onto Clip paints the skeleton at once.
export default function AnalyseLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ background: '#0A1024' }}><AppRouteSkeleton /></div>}>
      <AnalyseReady>{children}</AnalyseReady>
    </Suspense>
  );
}

async function AnalyseReady({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>;
  await ensureProfile(user);
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
