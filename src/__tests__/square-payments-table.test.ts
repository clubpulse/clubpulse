import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

// The v6 table is square_payments so it never collides with the legacy Stripe public.payments table.
describe('square_payments table name', () => {
  const sql = readFileSync(join(process.cwd(), 'supabase/migrations/20261213000001_v6_square_marketplace.sql'), 'utf8');
  it('migration creates square_payments and never a bare payments table', () => {
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS square_payments\b/);
    expect(sql).not.toMatch(/(CREATE TABLE IF NOT EXISTS|REFERENCES|ALTER TABLE|ON) payments\b/);
    expect(sql).toMatch(/payment_id\s+UUID REFERENCES square_payments\(id\)/);
  });
  it('code reads and writes square_payments only', () => {
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
    const bad = walk(join(process.cwd(), 'src')).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__')).filter((f) => /from\('payments'\)/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
