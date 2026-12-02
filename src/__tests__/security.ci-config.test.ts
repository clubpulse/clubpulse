import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('dependency and secret scanning config', () => {
  it('has weekly, grouped Dependabot updates for web, Expo and Actions', () => {
    const yml = read('.github/dependabot.yml');
    for (const [ecosystem, directory] of [['npm', '/'], ['npm', '/expo'], ['github-actions', '/']]) {
      expect(yml).toMatch(new RegExp(`package-ecosystem: ${ecosystem}\\n\\s+directory: ${directory}\\n\\s+schedule:\\n\\s+interval: weekly`));
    }
    expect(yml.match(/update-types: \[minor, patch\]/g)).toHaveLength(3);
  });

  it('fails the pull request on a high advisory and on a secret, on every pull request', () => {
    const yml = read('.github/workflows/ci.yml');
    expect(yml).toMatch(/pull_request:/);
    const audit = yml.slice(yml.indexOf('\n  audit:'), yml.indexOf('\n  secrets:'));
    expect(audit).toMatch(/runs-on: ubuntu-latest/);
    expect(audit).not.toMatch(/continue-on-error/);
    expect(audit).toMatch(/npm audit --audit-level=high/);
    expect(audit).toMatch(/working-directory: expo/);
    const secrets = yml.slice(yml.indexOf('  secrets:'));
    expect(secrets).not.toMatch(/continue-on-error/);
    expect(secrets).toMatch(/fetch-depth: 0/);
    expect(secrets).toMatch(/sha256sum -c/);
    expect(secrets).toMatch(/--config \.gitleaks\.toml/);
    // The existing job that merges are gated on must still be there
    expect(yml).toMatch(/\n  web:\n/);
  });

  it('allows only the Expo publishable key, in one file, and no real secrets', () => {
    const toml = read('.gitleaks.toml');
    expect(toml).toMatch(/useDefault = true/);
    expect(toml).toMatch(/paths = \['''\^expo\/eas\\\.json\$'''\]/);
    expect(toml).toMatch(/sb_publishable_/);
    expect(toml).not.toMatch(/sk_live|service_role/i);
    const eas = read('expo/eas.json');
    const keys = [...eas.matchAll(/"EXPO_PUBLIC_SUPABASE_ANON_KEY"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) expect(key.startsWith('sb_publishable_')).toBe(true);
  });

  it('has a security policy that names keys but holds no values', () => {
    const md = read('SECURITY.md');
    expect(md).toMatch(/Report a vulnerability/);
    expect(md).toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(md).not.toMatch(/sk_(live|test)_|eyJ[A-Za-z0-9_-]{20,}|sb_(secret|publishable)_[A-Za-z0-9]/);
  });
});
