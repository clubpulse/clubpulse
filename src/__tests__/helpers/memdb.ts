// A small in-memory stand-in for the Supabase admin client, for tests that need filters (eq, in, not) to matter.
// Not Postgres: embedded selects return the row as stored, and `.not('a.b', ...)` on an embedded column is ignored, so
// fixture rows for embedded tables should already be the rows the real query would keep.
export type Row = Record<string, unknown>;
export const memdb = {
  tables: {} as Record<string, Row[]>,
  writes: [] as Array<{ table: string; op: string; row: unknown }>,
  /** When set, the next write resolves to this instead of the default, then clears. Reads are not affected. */
  nextWrite: null as null | { data: unknown; error: { message: string } | null },
  reset(tables: Record<string, Row[]>) { this.tables = tables; this.writes = []; this.nextWrite = null; },
};

/**
 * The same answer as public.is_known_adult: a real date of birth of 18 or over, and no junior mark on any membership,
 * including one that is no longer active.
 */
export function isKnownAdult(userId: unknown): boolean {
  const profile = (memdb.tables.profiles ?? []).find((p) => p.id === userId);
  const dob = typeof profile?.date_of_birth === 'string' ? profile.date_of_birth.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  const now = new Date();
  const limit = new Date(Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate()));
  const born = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(born.getTime()) || born.getTime() > limit.getTime()) return false;
  return !(memdb.tables.club_members ?? []).some((m) => m.user_id === userId && m.is_junior === true);
}

export function client() {
  return {
    from: (table: string) => {
      const f: Array<(r: Row) => boolean> = [];
      let single = false;
      let op: string | null = null;
      const c: Record<string, unknown> = {};
      let selected = false;
      c.select = () => { selected = true; return c; };
      c.eq = (k: string, v: unknown) => { f.push((r) => r[k] === v); return c; };
      c.neq = (k: string, v: unknown) => { f.push((r) => r[k] !== v); return c; };
      c.in = (k: string, vs: unknown[]) => { f.push((r) => vs.includes(r[k])); return c; };
      c.is = (k: string, v: unknown) => { f.push((r) => (v === null ? r[k] == null : r[k] === v)); return c; };
      c.gt = (k: string, v: unknown) => { f.push((r) => String(r[k]) > String(v)); return c; };
      c.not = (k: string) => { if (!k.includes('.')) f.push((r) => r[k] != null); return c; };
      c.contains = (k: string, want: Row) => { f.push((r) => { const have = (r[k] ?? {}) as Row; return Object.entries(want).every(([kk, v]) => have[kk] === v); }); return c; };
      c.or = () => c; // not evaluated: fixtures for queries that use it should simply be empty or already narrowed
      c.order = () => c;
      c.limit = () => c;
      c.maybeSingle = () => { single = true; return c; };
      c.single = () => { single = true; return c; };
      for (const o of ['insert', 'update', 'upsert', 'delete']) c[o] = (row?: unknown) => { memdb.writes.push({ table, op: o, row }); op = o; return c; };
      c.then = (res: (v: unknown) => unknown) => {
        if (op && memdb.nextWrite) {
          const next = memdb.nextWrite;
          memdb.nextWrite = null;
          return res(next);
        }
        if (op === 'insert') return res({ data: single ? { id: 'new1' } : null, error: null });
        // An update that is followed by .select() returns the rows it matched, like Postgres
        if (op === 'update' && selected) return res({ data: (memdb.tables[table] ?? []).filter((r) => f.every((fn) => fn(r))), error: null });
        if (op) return res({ data: null, error: null });
        const rows = (memdb.tables[table] ?? []).filter((r) => f.every((fn) => fn(r)));
        return res({ data: single ? rows[0] ?? null : rows, count: rows.length, error: null });
      };
      return c;
    },
    rpc: async (fn: string, args?: Record<string, unknown>) => {
      if (fn === 'is_known_adult') return { data: isKnownAdult(args?.p_user), error: null };
      throw new Error(`rpc ${fn} is not stubbed`);
    },
  };
}
