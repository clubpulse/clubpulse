import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { api } from '../lib/api';
import type { MemberRole, UserRole, ApprovalRequest, LinkedJunior } from '../lib/roles';
import { hasRole, approvedRoles } from '../lib/roles';
import {
  INITIAL_ROLES_SESSION,
  beginRolesLoad,
  finishRolesLoadFailure,
  finishRolesLoadSuccess,
  rolesForCurrentUser,
  type RolesSession,
} from '../lib/rolesSession';

type ClubInfo = {
  id: string;
  name: string;
  subscription_tier: string | null;
  member_count: number;
};

type UseRolesReturn = {
  /** All role assignments for this user (approved + pending) */
  roles: MemberRole[];
  /** Only approved roles */
  active: UserRole[];
  /** Quick checks */
  isAdmin: boolean;
  isCoach: boolean;
  isParent: boolean;
  isVolunteer: boolean;
  isPlayer: boolean;
  /** The club this user belongs to */
  club: ClubInfo | null;
  /** This person is under 18 (by date of birth or a club's mark): no Community tab */
  isJunior: boolean;
  /** True only after a successful roles load for the signed-in user */
  juniorKnown: boolean;
  /** Someone is signed in */
  signedIn: boolean;
  /** Linked juniors (for parents) */
  juniors: LinkedJunior[];
  /** Pending approval requests (for admins) */
  approvalQueue: ApprovalRequest[];
  /** Loading state */
  loading: boolean;
  /** True when the last load failed; the roles shown may then be incomplete */
  error: boolean;
  /** Refresh all data */
  refresh: () => Promise<void>;
};

export function useRoles(): UseRolesReturn {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [roles, setRoles] = useState<MemberRole[]>([]);
  const [club, setClub] = useState<ClubInfo | null>(null);
  const [juniors, setJuniors] = useState<LinkedJunior[]>([]);
  const [approvalQueue, setApprovalQueue] = useState<ApprovalRequest[]>([]);
  const [session, setSession] = useState<RolesSession>(INITIAL_ROLES_SESSION);
  const seq = useRef(0);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const load = useCallback(async () => {
    const my = ++seq.current;
    const started = beginRolesLoad(sessionRef.current, userId, authLoading);
    setSession(started);
    if (authLoading) return;
    if (!userId) {
      setRoles([]);
      setClub(null);
      setJuniors([]);
      setApprovalQueue([]);
      return;
    }
    if (started.loadedFor !== userId) {
      setRoles([]);
      setClub(null);
      setJuniors([]);
      setApprovalQueue([]);
    }
    try {
      // The server works out roles from user_roles and club_members; see /api/profile/roles
      const data = await api<{
        roles: MemberRole[];
        club: ClubInfo | null;
        juniors: LinkedJunior[];
        approvalQueue: ApprovalRequest[];
        junior?: boolean;
      }>('/api/profile/roles');
      if (my !== seq.current) return;
      setRoles(data.roles);
      setClub(data.club);
      setJuniors(data.juniors);
      setApprovalQueue(data.approvalQueue);
      setSession(finishRolesLoadSuccess(userId, data.junior === true));
    } catch {
      if (my !== seq.current) return;
      const failed = finishRolesLoadFailure(started, userId);
      // Keep whatever was loaded before for this same user; on a first load that means player only.
      // The flag lets screens say so instead of silently hiding role sections.
      if (!failed.juniorKnown) {
        setRoles((current) => (current.length > 0 ? current : [{ role: 'player', status: 'approved', granted_at: null }]));
      }
      setSession(failed);
    }
  }, [authLoading, userId]);

  useEffect(() => { load(); }, [load]);

  const current = rolesForCurrentUser(session, { loading: authLoading, userId });
  const active = approvedRoles(roles);

  return {
    roles,
    active,
    isAdmin: hasRole(roles, 'club_admin'),
    isCoach: hasRole(roles, 'coach'),
    isParent: hasRole(roles, 'parent'),
    isVolunteer: hasRole(roles, 'volunteer'),
    isPlayer: hasRole(roles, 'player'),
    club,
    isJunior: current.isJunior,
    juniorKnown: current.juniorKnown,
    signedIn: !!userId && !authLoading,
    juniors,
    approvalQueue,
    loading: current.loading,
    error: current.error,
    refresh: load,
  };
}
