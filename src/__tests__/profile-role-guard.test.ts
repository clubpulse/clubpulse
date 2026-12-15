import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');

function filesMatching(dir: string, pattern: RegExp): string[] {
  const hits: string[] = [];
  const walk = (d: string) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name) && pattern.test(fs.readFileSync(full, 'utf8'))) hits.push(path.relative(root, full));
    }
  };
  walk(dir);
  return hits.sort();
}

describe('profiles.role', () => {
  const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261215000001_protect_profile_role.sql'), 'utf8')
    .split('\n').filter((line) => !line.trim().startsWith('--')).join('\n');

  it('blocks anon and authenticated from inserting or changing the role, and is safe to run twice', () => {
    expect(migration).toContain("current_user IN ('anon', 'authenticated')");
    expect(migration).toContain('BEFORE INSERT OR UPDATE ON public.profiles');
    expect(migration).toContain('DROP TRIGGER IF EXISTS profiles_protect_role');
    expect(migration).toContain("SET search_path TO 'public'");
    expect(migration).toContain('REVOKE ALL ON FUNCTION public.protect_profile_role() FROM PUBLIC, anon, authenticated');
    expect(migration).not.toMatch(/SECURITY DEFINER/);
    expect(migration).toContain('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated');
    expect(migration).toContain('full_name');
    expect(migration).toContain('push_token');
  });

  it('is not written from the client; staff set it with the service role', () => {
    const pattern = /from\(['"]profiles['"]\)\s*\.\s*(update|upsert|insert)\(\s*\{[^}]*\brole\s*:/;
    const writers = [...filesMatching(path.join(root, 'src'), pattern), ...filesMatching(path.join(root, 'expo'), pattern)];
    expect(writers).toEqual(['src/app/(platform-admin)/admin/users/actions.ts']);
    const staff = fs.readFileSync(path.join(root, 'src/app/(platform-admin)/admin/users/actions.ts'), 'utf8');
    expect(staff).toContain('createAdminClient()');
  });
});
