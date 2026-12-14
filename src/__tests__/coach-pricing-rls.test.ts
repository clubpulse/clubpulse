import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('coach pricing writes', () => {
  const sql = readFileSync(join(__dirname, '../../supabase/migrations/20261214000003_coach_pricing_server_write.sql'), 'utf8');
  it('drops the signed-in write policy and revokes browser writes', () => {
    expect(sql).toMatch(/drop policy if exists coach_pricing_own_write on public\.coach_pricing_sheets/i);
    expect(sql).toMatch(/revoke insert, update, delete on public\.coach_pricing_sheets from public, anon, authenticated/i);
    expect(sql).not.toMatch(/create policy/i);
  });
});
