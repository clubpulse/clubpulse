// Idempotency keys on the two spend functions, run against a scratch local Postgres.
// A key may only replay the redemption it originally created.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const db = 'shiftup_rewards_idem_test';
const migrations = path.join(__dirname, '../../supabase/migrations');

function psql(database: string, sql: string): string {
  return execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q', '-t', '-A'], {
    input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  });
}

let available = true;
try { execFileSync('sudo', ['-u', 'postgres', 'psql', '-d', 'postgres', '-q', '-t', '-A', '-c', 'select 1'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch { available = false; }
const maybe = available ? describe : describe.skip;

const USER = '00000000-0000-0000-0000-000000000001';
const GIFT = '00000000-0000-0000-0000-0000000000aa';
const OFFER_D = '00000000-0000-0000-0000-0000000000b1';
const OFFER_E = '00000000-0000-0000-0000-0000000000b2';

function json(sql: string): Record<string, unknown> {
  return JSON.parse(psql(db, sql).trim()) as Record<string, unknown>;
}
function balance(): number {
  return Number(psql(db, `SELECT flexi_balance + reward_balance FROM creds_wallet WHERE user_id='${USER}'`).trim());
}
function redemptionCount(): number {
  return Number(psql(db, `SELECT count(*) FROM reward_redemptions WHERE user_id='${USER}'`).trim());
}

maybe('reward idempotency keys stay bound to the original redemption', () => {
  jest.setTimeout(120000);

  beforeAll(() => {
    psql('postgres', `DROP DATABASE IF EXISTS ${db}`);
    psql('postgres', `CREATE DATABASE ${db}`);
    psql(db, `
      CREATE EXTENSION IF NOT EXISTS pgcrypto;
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY);
      DO $$ BEGIN CREATE ROLE anon NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE ROLE authenticated NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE ROLE service_role NOLOGIN BYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      CREATE TABLE creds_wallet (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
        flexi_balance INTEGER NOT NULL DEFAULT 0,
        reward_balance INTEGER NOT NULL DEFAULT 0,
        lifetime_earned INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE rewards_catalogue (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        description TEXT,
        creds_cost INTEGER NOT NULL CHECK (creds_cost > 0),
        category TEXT,
        awin_merchant_id TEXT,
        deep_link TEXT,
        stock_count INTEGER,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE reward_redemptions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
        reward_id UUID NOT NULL REFERENCES rewards_catalogue(id),
        creds_spent INTEGER NOT NULL CHECK (creds_spent >= 0),
        redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        status TEXT NOT NULL DEFAULT 'pending',
        fulfilment_data JSONB NOT NULL DEFAULT '{}',
        voucher_token TEXT,
        notes TEXT
      );
      CREATE TABLE scores_rules (
        source TEXT PRIMARY KEY, label TEXT, description TEXT, category TEXT,
        default_amount INTEGER, counts_to_cap BOOLEAN, sort_order INTEGER
      );
      CREATE TABLE club_members (club_id uuid, user_id uuid, is_active boolean);
      CREATE TABLE scores_ledger (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid, club_id uuid, source text, amount integer, reference text
      );
      INSERT INTO auth.users (id) VALUES ('${USER}');
      INSERT INTO creds_wallet (user_id, flexi_balance, reward_balance) VALUES ('${USER}', 1000, 0);
    `);
    psql(db, fs.readFileSync(path.join(migrations, '20261227000002_rewards_v1_earning_redeeming.sql'), 'utf8'));
    psql(db, fs.readFileSync(path.join(migrations, '20261227000005_awin_live_offers.sql'), 'utf8'));
    psql(db, fs.readFileSync(path.join(migrations, '20261228000001_redeem_idempotency_same_item.sql'), 'utf8'));
    psql(db, `
      INSERT INTO rewards_catalogue (id, slug, channel, title, creds_cost, category, gift_value_gbp, is_active) VALUES
        ('${GIFT}', 'gift-test', 'tremendous', 'Gift A', 50, 'gift_card', 5, true),
        ('${OFFER_D}', 'awin-promo-444', 'awin', 'Offer D', 20, 'offer', NULL, true),
        ('${OFFER_E}', 'awin-promo-555', 'awin', 'Offer E', 20, 'offer', NULL, true);
    `);
  });

  afterAll(() => { try { psql('postgres', `DROP DATABASE IF EXISTS ${db}`); } catch { /* best effort */ } });

  it('replays the same live offer for the same key and spends once', () => {
    const first = json(`SELECT unlock_awin_promotion_atomic('${USER}'::uuid, 111, 'idem-key-K', '{"voucher_code":"CODEA","shop_url":"https://shop-a.example","awin_promotion_id":111}'::jsonb)`);
    expect(first).toMatchObject({ ok: true, creds_spent: 20 });
    expect(first.repeat).toBeUndefined();
    const spent = balance();
    const again = json(`SELECT unlock_awin_promotion_atomic('${USER}'::uuid, 111, 'idem-key-K', '{"voucher_code":"CODEA"}'::jsonb)`);
    expect(again).toMatchObject({ ok: true, repeat: true, voucher_code: 'CODEA' });
    expect(balance()).toBe(spent);
  });

  it('refuses a different live offer that reuses the key, with no second row and no extra spend', () => {
    const before = balance();
    const rows = redemptionCount();
    const out = json(`SELECT unlock_awin_promotion_atomic('${USER}'::uuid, 222, 'idem-key-K', '{"voucher_code":"CODEB","shop_url":"https://shop-b.example","awin_promotion_id":222}'::jsonb)`);
    expect(out).toEqual({ ok: false, error: 'idempotency_conflict' });
    expect(JSON.stringify(out)).not.toContain('CODEA');
    expect(JSON.stringify(out)).not.toContain('CODEB');
    expect(JSON.stringify(out)).not.toContain('shop-a.example');
    expect(JSON.stringify(out)).not.toContain('shop-b.example');
    expect(balance()).toBe(before);
    expect(redemptionCount()).toBe(rows);
    expect(psql(db, `SELECT count(*) FROM reward_redemptions WHERE awin_promotion_id=222`).trim()).toBe('0');
  });

  it('still returns an offer the member already paid for, even with a different key', () => {
    const before = balance();
    const out = json(`SELECT unlock_awin_promotion_atomic('${USER}'::uuid, 111, 'idem-key-OTHER', '{"voucher_code":"CODEA"}'::jsonb)`);
    expect(out).toMatchObject({ ok: true, repeat: true, voucher_code: 'CODEA' });
    expect(balance()).toBe(before);
  });

  it('refuses a live offer that reuses a gift-card key', () => {
    const gift = json(`SELECT redeem_reward_atomic('${USER}'::uuid, '${GIFT}'::uuid, 'idem-key-GIFT')`);
    expect(gift).toMatchObject({ ok: true, creds_spent: 50 });
    const before = balance();
    const out = json(`SELECT unlock_awin_promotion_atomic('${USER}'::uuid, 333, 'idem-key-GIFT', '{"voucher_code":"CODEC","shop_url":"https://shop-c.example"}'::jsonb)`);
    expect(out).toEqual({ ok: false, error: 'idempotency_conflict' });
    expect(JSON.stringify(out)).not.toContain('CODEC');
    expect(JSON.stringify(out)).not.toContain('shop-c.example');
    expect(balance()).toBe(before);
  });

  it('refuses a different catalogue reward that reuses a key, including the offer fallback path', () => {
    const first = json(`SELECT redeem_reward_atomic('${USER}'::uuid, '${OFFER_D}'::uuid, 'idem-key-F')`);
    expect(first).toMatchObject({ ok: true, creds_spent: 20 });
    const before = balance();
    const again = json(`SELECT redeem_reward_atomic('${USER}'::uuid, '${OFFER_D}'::uuid, 'idem-key-F')`);
    expect(again).toMatchObject({ ok: true, repeat: true });
    expect(balance()).toBe(before);
    const other = json(`SELECT redeem_reward_atomic('${USER}'::uuid, '${OFFER_E}'::uuid, 'idem-key-F')`);
    expect(other).toEqual({ ok: false, error: 'idempotency_conflict' });
    expect(balance()).toBe(before);
  });

  it('the new migration stays locked to service_role', () => {
    const sql = fs.readFileSync(path.join(migrations, '20261228000001_redeem_idempotency_same_item.sql'), 'utf8');
    expect(sql).toContain('idempotency_conflict');
    expect(sql).toContain('REVOKE ALL ON FUNCTION redeem_reward_atomic(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION unlock_awin_promotion_atomic(UUID, BIGINT, TEXT, JSONB) TO service_role');
    expect(sql).not.toMatch(/DROP TABLE|DELETE FROM reward_redemptions|TRUNCATE/i);
  });
});
