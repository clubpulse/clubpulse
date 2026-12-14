import { grantVerifiedMembership, type JoinResult } from '@/lib/club/join';

type Row = { status: string } | null;

function admin(state: { row: Row; inserts: number; updates: number }) {
  const read = async () => ({ data: state.row, error: null });
  return {
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: read }) }) }),
      insert: async () => {
        state.inserts += 1;
        state.row = { status: 'verified' };
        return { error: null };
      },
      update: () => ({
        eq: () => ({
          eq: () => ({
            neq: () => ({
              select: () => ({
                maybeSingle: async () => {
                  state.updates += 1;
                  if (state.row?.status === 'removed') return { data: null, error: null };
                  state.row = { status: 'verified' };
                  return { data: { status: 'verified' }, error: null };
                },
              }),
            }),
          }),
        }),
      }),
    }),
  };
}

describe('grantVerifiedMembership', () => {
  it('does not turn a removed member back into a verified one', async () => {
    const state = { row: { status: 'removed' } as Row, inserts: 0, updates: 0 };
    const result: JoinResult = await grantVerifiedMembership(admin(state) as never, 'club', 'user', 'invite_link');
    expect(result).toBe('removed');
    expect(state.inserts).toBe(0);
    expect(state.updates).toBe(0);
    expect(state.row).toEqual({ status: 'removed' });
  });

  it('verifies someone new, and someone who was only pending', async () => {
    const fresh = { row: null as Row, inserts: 0, updates: 0 };
    expect(await grantVerifiedMembership(admin(fresh) as never, 'club', 'user', 'join_code')).toBe('verified');
    expect(fresh.inserts).toBe(1);
    const pending = { row: { status: 'pending' } as Row, inserts: 0, updates: 0 };
    expect(await grantVerifiedMembership(admin(pending) as never, 'club', 'user', 'invite_link')).toBe('verified');
    expect(pending.updates).toBe(1);
    expect(pending.row).toEqual({ status: 'verified' });
  });
});
