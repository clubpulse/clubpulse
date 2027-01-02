// Junior status is unknown until a successful roles load for the signed-in user.
// Screens that choose junior or adult privacy wording must wait for juniorKnown.

export type RolesSession = {
  userId: string | null;
  loadedFor: string | null;
  isJunior: boolean;
  juniorKnown: boolean;
  loading: boolean;
  error: boolean;
};

export const INITIAL_ROLES_SESSION: RolesSession = {
  userId: null,
  loadedFor: null,
  isJunior: false,
  juniorKnown: false,
  loading: true,
  error: false,
};

/** Auth is still starting, nobody is signed in, or the signed-in user changed. */
export function beginRolesLoad(prev: RolesSession, userId: string | null, authLoading: boolean): RolesSession {
  if (authLoading) {
    const sameUser = !!userId && prev.loadedFor === userId && prev.juniorKnown;
    return {
      userId,
      loadedFor: sameUser ? prev.loadedFor : null,
      isJunior: sameUser ? prev.isJunior : false,
      juniorKnown: sameUser,
      loading: true,
      error: false,
    };
  }
  if (!userId) {
    return { userId: null, loadedFor: null, isJunior: false, juniorKnown: false, loading: false, error: false };
  }
  if (prev.loadedFor !== userId) {
    return { userId, loadedFor: null, isJunior: false, juniorKnown: false, loading: true, error: false };
  }
  return { ...prev, userId, loading: true };
}

export function finishRolesLoadSuccess(userId: string, junior: boolean): RolesSession {
  return { userId, loadedFor: userId, isJunior: junior, juniorKnown: true, loading: false, error: false };
}

export function finishRolesLoadFailure(prev: RolesSession, userId: string): RolesSession {
  if (prev.loadedFor === userId && prev.juniorKnown) {
    return { ...prev, userId, loading: false, error: true };
  }
  return { userId, loadedFor: null, isJunior: false, juniorKnown: false, loading: false, error: true };
}

/** Values a screen can trust on this render, including the moment the signed-in user changes. */
export function rolesForCurrentUser(
  session: RolesSession,
  auth: { loading: boolean; userId: string | null },
): RolesSession {
  if (auth.loading) {
    return beginRolesLoad(session, auth.userId, true);
  }
  if (!auth.userId) {
    return { userId: null, loadedFor: null, isJunior: false, juniorKnown: false, loading: false, error: false };
  }
  if (session.userId !== auth.userId || session.loadedFor !== auth.userId) {
    if (session.error && session.userId === auth.userId && !session.juniorKnown) {
      return { userId: auth.userId, loadedFor: null, isJunior: false, juniorKnown: false, loading: false, error: true };
    }
    return { userId: auth.userId, loadedFor: null, isJunior: false, juniorKnown: false, loading: true, error: false };
  }
  return {
    ...session,
    isJunior: session.juniorKnown ? session.isJunior : false,
    juniorKnown: session.juniorKnown,
    loading: session.loading,
  };
}
