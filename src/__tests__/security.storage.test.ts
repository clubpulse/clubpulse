import fs from 'fs';
import path from 'path';
import { clipUploadProblem, MAX_CLIP_BYTES } from '@/lib/highlights';

const root = path.join(__dirname, '../..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' || entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('private media', () => {
  it('never builds public storage URLs', () => {
    const offenders = [...sourceFiles(path.join(root, 'src')), ...sourceFiles(path.join(root, 'expo'))]
      .filter((file) => /getPublicUrl|\/object\/public\//.test(fs.readFileSync(file, 'utf8')))
      .map((file) => path.relative(root, file))
      // withSignedUrls and clipStoragePath read OLD stored public URLs so they can be re-signed
      .filter((file) => file !== path.join('src', 'lib', 'highlights.ts'));
    expect(offenders).toEqual([]);
  });

  it('checks an uploaded clip on the server', () => {
    expect(clipUploadProblem({ size: 1000, mimetype: 'video/webm' })).toBeNull();
    expect(clipUploadProblem({ size: 1000, mimetype: 'video/mp4; codecs=avc1' })).toBeNull();
    expect(clipUploadProblem({ size: MAX_CLIP_BYTES + 1, mimetype: 'video/mp4' })).toMatch(/too large/);
    expect(clipUploadProblem({ size: 1000, mimetype: 'text/html' })).toMatch(/webm or mp4/);
    expect(clipUploadProblem({ size: 0, mimetype: 'video/mp4' })).toMatch(/empty/);
    expect(clipUploadProblem(null)).toMatch(/metadata/);
  });

  it('keeps the bucket private in a migration', () => {
    const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20261130000003_private_media_buckets.sql'), 'utf8');
    expect(sql).toMatch(/VALUES \('session-videos', 'session-videos', false, 20971520/);
    expect(sql).toMatch(/SET public = false/);
  });
});
