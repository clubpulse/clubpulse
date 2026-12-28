// Builds test-env/supabase/ (git-ignored output): config, then baseline, every repository migration, and the production-shape fix, in order.
// Then: cd test-env && supabase start   (Docker needed). Never run this against a linked production project.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const out = path.join(root, 'test-env/supabase');
const migrations = path.join(out, 'migrations');
fs.rmSync(migrations, { recursive: true, force: true });
fs.mkdirSync(migrations, { recursive: true });
fs.copyFileSync(path.join(out, 'config.template.toml'), path.join(out, 'config.toml'));
fs.copyFileSync(path.join(out, 'baseline.sql'), path.join(migrations, '00000000000000_test_baseline.sql'));
const real = fs.readdirSync(path.join(root, 'supabase/migrations')).filter((n) => n.endsWith('.sql')).sort();
for (const name of real) fs.copyFileSync(path.join(root, 'supabase/migrations', name), path.join(migrations, name));
fs.copyFileSync(path.join(out, 'after-migrations.sql'), path.join(migrations, '99999999999999_test_after_migrations.sql'));
if (fs.existsSync(path.join(root, 'supabase/.temp/project-ref'))) console.warn('Note: supabase/.temp/project-ref exists. This script does not use it, and the test stack must not be linked.');
console.log(`Prepared test-env/supabase with ${real.length} repository migrations. Next: cd test-env && supabase start`);
