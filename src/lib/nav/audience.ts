// Server-only. Looks up who is signed in so the menu and Home can be shaped for them.
import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { buildAudience, type Audience } from '@/lib/nav/menu';
import { adultFeatureDecision } from '@/lib/safeguarding/adult-features';

export const getAudience = cache(async (userId: string): Promise<Audience> => {
  const admin = createAdminClient();
  const [{ data: roles }, { data: memberships }, { data: profile }] = await Promise.all([
    admin.from('user_roles').select('role').eq('user_id', userId),
    admin.from('club_members').select('role, is_junior, is_active').eq('user_id', userId),
    admin.from('profiles').select('date_of_birth').eq('id', userId).maybeSingle(),
  ]);
  const active = (memberships ?? []).filter((m) => m.is_active !== false);
  return buildAudience({
    userRoles: (roles ?? []).map((r) => r.role as string),
    memberRoles: active.map((m) => m.role as string),
    junior: active.length > 0 && active.every((m) => m.is_junior === true),
    admin: active.some((m) => m.role === 'club_admin'),
    // Same rule the server enforces for Wellness and Coach AI. Only the links change here: the pages refuse anyway.
    featuresBlocked: !adultFeatureDecision({
      clubJunior: active.some((m) => m.is_junior === true),
      dob: (profile?.date_of_birth as string | null | undefined) ?? null,
      hasVerifiedParent: false, guardianConfirmed: false, latestParentDecision: null,
    }).eligible,
  });
});
