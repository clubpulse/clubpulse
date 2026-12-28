import path from 'node:path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { assertTestEnvironment } = require(path.join(__dirname, '..', 'scripts', 'test-env', 'guard.cjs'));

export default async function globalSetup() {
  // Refuses production, hosted projects that are not approved, and any real-world service key.
  assertTestEnvironment(process.env);
}
