// node scripts/test-env/validate-env.mjs   (reads .env.test.local first, then the process environment)
import { loadTestEnv } from './load-env.mjs';
import { environmentProblems } from './guard.cjs';

const env = loadTestEnv();
const problems = environmentProblems(env);
if (problems.length) { console.error('Test environment check failed:\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('Test environment check passed: local or approved test project, no production reference, no real-world services set.');
