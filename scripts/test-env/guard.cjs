// Refuses to run against anything that could be production, or that could send real emails, take payments or bill AI work.
// Used by validate-env, seed and reset, and by the Playwright global setup. Pure: pass an env object, get a list of problems.
// This module never prints a secret value.

/** The production project. No script in this folder may ever be pointed at it. */
const PRODUCTION_PROJECT_REF = 'nzdejcuvqpebmcqahups';
const PRODUCTION_HOSTS = ['shiftup.club', 'www.shiftup.club'];

/** Services that act in the real world. All must be unset in the test environment: use the local mail catcher, no payments, no AI. */
const MUST_BE_UNSET = [
  'ANTHROPIC_API_KEY', 'RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'SQUARE_ACCESS_TOKEN',
  'SQUARE_WEBHOOK_SIGNATURE_KEY', 'AWIN_API_TOKEN', 'AWIN_WEBHOOK_SECRET', 'NET_LAB_TRACKER_URL', 'NET_LAB_POSE_URL',
];

const LOCAL = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

function jwtRef(token) {
  try {
    const part = String(token).split('.')[1];
    const json = JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return typeof json.ref === 'string' ? json.ref : null;
  } catch { return null; }
}

function hostOf(value) {
  try { return new URL(value).hostname; } catch { return null; }
}

function environmentProblems(env = process.env) {
  const problems = [];
  if (env.SHIFTUP_TEST_ENV !== '1') problems.push('SHIFTUP_TEST_ENV=1 is not set. This is the explicit opt-in for the test environment.');

  // 1. Nothing anywhere may mention production
  for (const [key, value] of Object.entries(env)) {
    if (typeof value !== 'string' || !value) continue;
    if (value.includes(PRODUCTION_PROJECT_REF)) problems.push(`${key} refers to the production project. Refusing.`);
    if (PRODUCTION_HOSTS.some((h) => value.includes(h))) problems.push(`${key} refers to the production site. Refusing.`);
    if ((key.startsWith('NEXT_PUBLIC_SUPABASE') || key === 'SUPABASE_SERVICE_ROLE_KEY' || key.endsWith('_JWT')) && jwtRef(value) === PRODUCTION_PROJECT_REF) problems.push(`${key} is a production key. Refusing.`);
  }

  // 2. The database API must be local, or an owner-approved dedicated test project
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const host = url ? hostOf(url) : null;
  if (!url || !host) problems.push('NEXT_PUBLIC_SUPABASE_URL is missing or not a URL.');
  else if (!LOCAL.has(host)) {
    const ref = host.endsWith('.supabase.co') ? host.split('.')[0] : null;
    if (!ref) problems.push('NEXT_PUBLIC_SUPABASE_URL is neither a local address nor a hosted test project.');
    else if (ref === PRODUCTION_PROJECT_REF) problems.push('NEXT_PUBLIC_SUPABASE_URL is the production project. Refusing.');
    else if (env.SHIFTUP_TEST_PROJECT_REF !== ref) problems.push('A hosted project must be named in SHIFTUP_TEST_PROJECT_REF, and only after the owner has approved a dedicated test project.');
    else if (env.SHIFTUP_TEST_PROJECT_APPROVED !== 'owner-approved') problems.push('SHIFTUP_TEST_PROJECT_APPROVED=owner-approved is required for a hosted project.');
    for (const k of ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) {
      const r = env[k] ? jwtRef(env[k]) : null;
      if (r && r !== ref) problems.push(`${k} belongs to a different project from the one named in the URL.`);
    }
  }
  for (const k of ['TEST_DATABASE_URL', 'DATABASE_URL']) {
    const v = env[k];
    if (v && !LOCAL.has(hostOf(v) ?? '') && !/\.supabase\.(co|com)$/.test(hostOf(v) ?? '')) problems.push(`${k} is not local.`);
  }

  // 3. The app itself must be local
  const app = env.NEXT_PUBLIC_APP_URL;
  if (app && !LOCAL.has(hostOf(app) ?? '')) problems.push('NEXT_PUBLIC_APP_URL must be a local address.');

  // 4. No real-world side effects
  for (const k of MUST_BE_UNSET) if (env[k]) problems.push(`${k} is set. Unset it: the test environment sends no real email, takes no payment and runs no billable AI.`);

  return [...new Set(problems)];
}

function assertTestEnvironment(env = process.env) {
  const problems = environmentProblems(env);
  if (problems.length) {
    const error = new Error(`Test environment check failed:\n - ${problems.join('\n - ')}`);
    error.problems = problems;
    throw error;
  }
}

module.exports = { PRODUCTION_PROJECT_REF, PRODUCTION_HOSTS, MUST_BE_UNSET, environmentProblems, assertTestEnvironment };
