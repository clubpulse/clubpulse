import fs from 'fs';
import path from 'path';
import { OUTCOMES } from '@/lib/net-lab/contest/types';

const dir = path.join(__dirname, '../../supabase/migrations');
const file = fs.readdirSync(dir).find((f) => f.endsWith('_netlab_contest.sql'))!;
const sql = fs.readFileSync(path.join(dir, file), 'utf8');

describe('Net Lab contest migration', () => {
  it('is additive: it creates, never drops or alters what exists', () => {
    expect(sql).not.toMatch(/DROP\s+TABLE|DROP\s+COLUMN|TRUNCATE|ALTER\s+TABLE\s+public\.(?!netlab_)\w+\s+(DROP|ALTER)/i);
    expect(sql).not.toMatch(/DELETE\s+FROM\s+public\./i);
  });
  it('creates the four tables and turns on row level security for each', () => {
    for (const t of ['netlab_profiles', 'netlab_sessions', 'netlab_fields', 'netlab_balls']) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS public.${t}`);
      expect(sql).toContain(`ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY;`);
    }
  });
  it('gives anon nothing and keeps profile totals server-written', () => {
    expect(sql).toContain('REVOKE ALL ON public.netlab_profiles, public.netlab_sessions, public.netlab_fields, public.netlab_balls FROM PUBLIC, anon;');
    expect(sql).toContain('GRANT SELECT, INSERT ON public.netlab_profiles TO authenticated;');
    expect(sql).not.toMatch(/GRANT[^;]*UPDATE[^;]*netlab_profiles[^;]*TO authenticated/);
  });
  it('allows exactly the engine outcomes', () => {
    for (const o of OUTCOMES) expect(sql).toContain(`'${o}'`);
  });
  it('every SECURITY DEFINER function sets a search path and revokes public execute', () => {
    const fns = sql.match(/CREATE OR REPLACE FUNCTION public\.(\w+)\(/g) ?? [];
    expect(fns.length).toBe(3);
    for (const f of fns) {
      const name = /public\.(\w+)\(/.exec(f)![1];
      expect(sql).toMatch(new RegExp(`REVOKE ALL ON FUNCTION public\\.${name}\\(`));
    }
    expect((sql.match(/SECURITY DEFINER/g) ?? []).length).toBe(3);
    expect((sql.match(/SET search_path = public, pg_temp/g) ?? []).length).toBe(3);
  });
  it('writes go through the creator and the under-18 safeguarding function', () => {
    expect(sql).toContain('net_lab_may_store');
    expect(sql).toContain('netlab_is_creator(session_id)');
  });
  it('holds no media: evidence is references only and size capped', () => {
    expect(sql).toContain('length(evidence::text) <= 1000');
    expect(sql).not.toMatch(/bytea|\bblob\b/i);
  });
  it('RLS: a player reads only sessions they play in, and only the balls and field of those sessions', () => {
    expect(sql).toContain('CREATE POLICY netlab_sessions_select ON public.netlab_sessions FOR SELECT TO authenticated\n  USING (bowler_id = (SELECT auth.uid()) OR batter_id = (SELECT auth.uid()));');
    expect(sql).toContain('CREATE POLICY netlab_balls_select ON public.netlab_balls FOR SELECT TO authenticated USING (public.netlab_is_participant(session_id));');
    expect(sql).toContain('CREATE POLICY netlab_fields_select ON public.netlab_fields FOR SELECT TO authenticated USING (public.netlab_is_participant(session_id));');
    expect(sql).toContain('CREATE POLICY netlab_profiles_select ON public.netlab_profiles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));');
    // no select policy opens a table to everyone signed in
    expect(sql).not.toMatch(/FOR SELECT[^;]*USING \(true\)/i);
  });
});

describe('Net Lab batting hand migration', () => {
  const hand = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('_netlab_batting_hand.sql'))!), 'utf8');
  it('is additive and only lets a player change their own hand', () => {
    expect(hand).not.toMatch(/DROP\s+(TABLE|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
    expect(hand).toContain("batting_hand text NOT NULL DEFAULT 'RHB'");
    expect(hand).toContain("CHECK (batting_hand IN ('RHB', 'LHB'))");
    expect(hand).toContain('GRANT UPDATE (batting_hand) ON public.netlab_profiles TO authenticated;');
    expect(hand).not.toMatch(/GRANT\s+UPDATE\s+ON\s+public\.netlab_profiles/i);
  });
  it('copies the hand into the session in the database, as a hardened definer function', () => {
    expect(hand).toContain('SECURITY DEFINER SET search_path = public, pg_temp');
    expect(hand).toMatch(/REVOKE ALL ON FUNCTION public\.netlab_snapshot_hand\(\) FROM PUBLIC, anon;/);
    expect(hand).toContain("'batterHand'");
  });
});
