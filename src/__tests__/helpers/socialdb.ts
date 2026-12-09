// A stateful in-memory stand-in for the Supabase admin client, for the social sign-in tests. Unlike memdb it applies
// inserts, updates, upserts and deletes to the rows, so a test can check what an account looks like afterwards and
// the order things were written in. Not Postgres: only the filters these tests use (eq, in, is) are understood.
export type Row = Record<string, unknown>;
export const socialdb = {
  tables: {} as Record<string, Row[]>,
  log: [] as Array<{ table: string; op: string; row?: unknown }>,
  reset(tables: Record<string, Row[]> = {}) {
    this.tables = { profiles: [], user_roles: [], guardian_consents: [], ...tables };
    this.log = [];
  },
};

export function client() {
  return {
    from: (table: string) => {
      const rows = () => (socialdb.tables[table] ??= []);
      const filters: Array<(r: Row) => boolean> = [];
      let op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
      let payload: Row | Row[] | undefined;
      let ignoreDuplicates = false;
      let single = false;
      const matched = () => rows().filter((r) => filters.every((f) => f(r)));
      const run = () => {
        if (op === 'select') { const m = matched(); return { data: single ? m[0] ?? null : m, error: null }; }
        socialdb.log.push({ table, op, row: payload });
        if (op === 'insert') { for (const r of [payload as Row | Row[]].flat()) rows().push({ ...r }); }
        else if (op === 'upsert') {
          for (const r of [payload as Row | Row[]].flat()) {
            const at = rows().findIndex((x) => x.id === r.id);
            if (at === -1) rows().push({ ...r });
            else if (!ignoreDuplicates) rows()[at] = { ...rows()[at], ...r };
          }
        } else if (op === 'update') { for (const r of matched()) Object.assign(r, payload as Row); }
        else if (op === 'delete') { socialdb.tables[table] = rows().filter((r) => !filters.every((f) => f(r))); }
        return { data: null, error: null };
      };
      const c: Record<string, unknown> = {};
      c.select = () => c;
      c.eq = (k: string, v: unknown) => { filters.push((r) => r[k] === v); return c; };
      c.in = (k: string, vs: unknown[]) => { filters.push((r) => vs.includes(r[k])); return c; };
      c.is = (k: string, v: unknown) => { filters.push((r) => (v === null ? r[k] == null : r[k] === v)); return c; };
      c.limit = () => c;
      c.maybeSingle = () => { single = true; return c; };
      c.insert = (row: Row | Row[]) => { op = 'insert'; payload = row; return c; };
      c.update = (row: Row) => { op = 'update'; payload = row; return c; };
      c.delete = () => { op = 'delete'; return c; };
      c.upsert = (row: Row | Row[], opts?: { ignoreDuplicates?: boolean }) => { op = 'upsert'; payload = row; ignoreDuplicates = !!opts?.ignoreDuplicates; return c; };
      c.then = (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej);
      return c;
    },
  };
}

type IdentityInput = { provider: string; email?: string; verified?: boolean | string };

/** A Supabase user as the callback sees it, with the identities a provider sign-in leaves behind. */
export function makeUser(id: string, identities: IdentityInput[], over: Row = {}) {
  const providers = identities.map((i) => i.provider);
  return {
    id,
    email: identities.find((i) => i.email)?.email ?? 'ada@example.com',
    app_metadata: { provider: providers[0], providers },
    user_metadata: {},
    identities: identities.map((i) => ({
      provider: i.provider,
      identity_data: { ...(i.email ? { email: i.email, email_verified: i.verified ?? true } : {}) },
    })),
    ...over,
  } as never;
}
