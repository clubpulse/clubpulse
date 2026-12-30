import { PRODUCTION, STAGING, refuseEnv, usage } from '../../scripts/reports/render-for-user';

describe('standalone report renderer guards', () => {
  it('asks for a user id', () => {
    expect(usage()).toContain('<user-id>');
  });

  it('refuses missing credentials, staging, and any non-production URL', () => {
    expect(refuseEnv('', 'key')).toMatch(/SUPABASE/);
    expect(refuseEnv(`https://${STAGING}.supabase.co`, 'key')).toMatch(/staging/);
    expect(refuseEnv('https://example.supabase.co', 'key')).toMatch(/production only/);
    expect(refuseEnv(`https://${PRODUCTION}.supabase.co`, 'key')).toBeNull();
  });
});
