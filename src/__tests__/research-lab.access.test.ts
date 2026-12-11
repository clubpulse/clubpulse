import { researchLabAllowed, STAGING_SUPABASE_REF } from '@/lib/research-lab/access';

const STAGING_URL = `https://${STAGING_SUPABASE_REF}.supabase.co`;
const PROD_URL = 'https://nzdejcuvqpebmcqahups.supabase.co';
const good = (over: Record<string, string | undefined> = {}) => ({
  VERCEL_ENV: 'preview', NODE_ENV: 'production', RESEARCH_LAB_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: STAGING_URL,
  RESEARCH_LAB_ALLOWED_USER_IDS: 'id-1, id-2', RESEARCH_LAB_ALLOWED_EMAILS: ' Ishwar@Example.com ,hari@example.com,', ...over,
});
const me = { id: 'id-1', email: 'x@example.com' };

describe('researchLabAllowed', () => {
  it('opens for an allowlisted user on a staging preview', () => expect(researchLabAllowed(good(), me)).toBe(true));
  it('is closed in production even with everything else valid', () => expect(researchLabAllowed(good({ VERCEL_ENV: 'production' }), me)).toBe(false));
  it('is closed in a plain production build with no Vercel env', () => expect(researchLabAllowed(good({ VERCEL_ENV: undefined, NODE_ENV: 'production' }), me)).toBe(false));
  it('is open in local development', () => expect(researchLabAllowed(good({ VERCEL_ENV: undefined, NODE_ENV: 'development' }), me)).toBe(true));
  it.each([undefined, '', 'TRUE', '1', 'yes'])('is closed when the flag is %p', (flag) => expect(researchLabAllowed(good({ RESEARCH_LAB_ENABLED: flag }), me)).toBe(false));
  it('is closed against the production Supabase project even with the flag on', () => expect(researchLabAllowed(good({ NEXT_PUBLIC_SUPABASE_URL: PROD_URL }), me)).toBe(false));
  it('is closed when the Supabase URL is missing, malformed or only mentions the staging ref', () => {
    expect(researchLabAllowed(good({ NEXT_PUBLIC_SUPABASE_URL: undefined }), me)).toBe(false);
    expect(researchLabAllowed(good({ NEXT_PUBLIC_SUPABASE_URL: 'not a url' }), me)).toBe(false);
    expect(researchLabAllowed(good({ NEXT_PUBLIC_SUPABASE_URL: `https://evil.example/${STAGING_SUPABASE_REF}.supabase.co` }), me)).toBe(false);
  });
  it('is closed for a signed-out visitor', () => expect(researchLabAllowed(good(), null)).toBe(false));
  it('is closed for a signed-in user on neither list', () => expect(researchLabAllowed(good(), { id: 'other', email: 'other@example.com' })).toBe(false));
  it('allows nobody when both lists are empty or missing', () => {
    expect(researchLabAllowed(good({ RESEARCH_LAB_ALLOWED_USER_IDS: '', RESEARCH_LAB_ALLOWED_EMAILS: '' }), me)).toBe(false);
    expect(researchLabAllowed(good({ RESEARCH_LAB_ALLOWED_USER_IDS: undefined, RESEARCH_LAB_ALLOWED_EMAILS: undefined }), { id: '', email: '' })).toBe(false);
  });
  it('allows by user id, with spaces around entries', () => expect(researchLabAllowed(good(), { id: 'id-2', email: null })).toBe(true));
  it('allows by email, ignoring case and spaces', () => {
    expect(researchLabAllowed(good(), { id: 'nope', email: 'ISHWAR@example.COM' })).toBe(true);
    expect(researchLabAllowed(good(), { id: 'nope', email: ' hari@example.com ' })).toBe(true);
  });
});
