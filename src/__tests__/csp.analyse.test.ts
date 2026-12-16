import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '../..');
const configSource = readFileSync(join(root, 'next.config.ts'), 'utf8');
const analyseSource = readFileSync(join(root, 'src/components/analyse/AnalyseClient.tsx'), 'utf8');

type Directive = 'script-src' | 'connect-src';

function contentSecurityPolicy(source: string): string {
  const start = source.indexOf('const csp = [');
  const end = source.indexOf('].join', start);
  if (start < 0 || end < 0) throw new Error('csp array not found in next.config.ts');
  const directives = [...source.slice(start, end).matchAll(/"([^"]*)"/g)].map((match) => match[1]);
  if (directives.length === 0) throw new Error('csp directives not found in next.config.ts');
  return directives.join('; ');
}

function directiveSources(csp: string, name: string): string[] {
  const part = csp.split(';').map((item) => item.trim()).find((item) => item === name || item.startsWith(`${name} `));
  if (!part) throw new Error(`missing ${name}`);
  return part.split(/\s+/).slice(1);
}

/** CSP3 host-source match, enough to tell a real allowlist entry from `https:` or `*`. */
function sourceAllows(source: string, urlString: string): boolean {
  if (source === '*') return true;
  if (source.startsWith("'")) return false;
  const url = new URL(urlString);
  if (/^[a-z][a-z0-9+.-]*:$/i.test(source)) return url.protocol === source.toLowerCase();

  const schemeSplit = source.split('://');
  if (schemeSplit.length !== 2) return false;
  const [scheme, rest] = schemeSplit;
  if (url.protocol !== `${scheme.toLowerCase()}:`) return false;

  const slash = rest.indexOf('/');
  const hostPort = slash === -1 ? rest : rest.slice(0, slash);
  const path = slash === -1 ? '' : rest.slice(slash);
  const colon = hostPort.lastIndexOf(':');
  const host = (colon === -1 ? hostPort : hostPort.slice(0, colon)).toLowerCase();
  const port = colon === -1 ? '' : hostPort.slice(colon + 1);
  if (port) {
    if (url.port !== port) return false;
  } else if (url.port !== '') return false;

  const hostname = url.hostname.toLowerCase();
  if (host.startsWith('*.')) {
    const suffix = host.slice(2);
    if (hostname === suffix || !hostname.endsWith(`.${suffix}`)) return false;
  } else if (hostname !== host) return false;

  if (path === '') return true;
  if (path.endsWith('/')) return url.pathname.startsWith(path);
  return url.pathname === path;
}

function allowingSource(sources: string[], url: string): string | undefined {
  return sources.find((source) => sourceAllows(source, url));
}

function externalUrlConstants(source: string): { name: string; url: string }[] {
  return [...source.matchAll(/const\s+([A-Z][A-Z0-9_]*)\s*=\s*(?:\r?\n\s*)?(['"`])(https?:\/\/[^'"`]+)\2/g)]
    .map((match) => ({ name: match[1], url: match[3] }));
}

describe('report-only CSP and the /analyse pages', () => {
  it('matches host sources the way a browser would', () => {
    const script = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.0.0/dist/ort-wasm-simd-threaded.mjs';
    expect(sourceAllows('https://cdn.jsdelivr.net', script)).toBe(true);
    expect(sourceAllows('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.0.0/dist/', script)).toBe(true);
    expect(sourceAllows('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.0.0/dist', script)).toBe(false);
    expect(sourceAllows('https://cdn.jsdelivr.net', 'https://storage.googleapis.com/x')).toBe(false);
    expect(sourceAllows('https:', script)).toBe(true);
    expect(sourceAllows("'self'", script)).toBe(false);
    expect(sourceAllows('*', script)).toBe(true);
    expect(sourceAllows('https://*.supabase.co', 'https://abc.supabase.co/rest/v1/x')).toBe(true);
    expect(sourceAllows('https://*.supabase.co', 'https://supabase.co/rest/v1/x')).toBe(false);
  });

  it('has no external model or wasm URL in AnalyseClient or Fielding: the models come from this site', () => {
    const fielding = readFileSync(join(root, 'src/components/analyse/FieldingAnalyseClient.tsx'), 'utf8');
    expect(externalUrlConstants(analyseSource)).toEqual([]);
    expect(externalUrlConstants(fielding)).toEqual([]);
    expect(analyseSource).toMatch(/RtmLandmarker/);
    expect(fielding).toMatch(/RtmLandmarker/);
  });

  it('no longer allows storage.googleapis.com: nothing is fetched from it', () => {
    const csp = contentSecurityPolicy(configSource);
    expect(allowingSource(directiveSources(csp, 'connect-src'), 'https://storage.googleapis.com/x')).toBeUndefined();
    expect(allowingSource(directiveSources(csp, 'script-src'), 'https://storage.googleapis.com/x')).toBeUndefined();
  });

  it('keeps the policy report-only', () => {
    expect(configSource).toMatch(/key:\s*'Content-Security-Policy-Report-Only',\s*value:\s*csp/);
    expect(configSource).not.toMatch(/['"]Content-Security-Policy['"]/);
  });
});

/**
 * RTMW / RTMPose through onnxruntime-web (NOT YET WIRED IN: nothing in src imports it, there is no new dependency).
 * These are the requests that path will make. The test records which are already allowed by the report-only
 * policy and which need a deliberate change, so the host list cannot grow by accident.
 * onnxruntime-web fetches its own loader module and .wasm from the host it is told to (wasmPaths); the
 * version in the URL is a placeholder until the dependency is added. Multi-threaded wasm also needs
 * cross-origin isolation (COOP and COEP headers), which this policy does not set, so without them it runs
 * single-threaded. Neither is added here.
 */
describe('report-only CSP and the planned ONNX pose models', () => {
  const csp = contentSecurityPolicy(configSource);
  const ortBase = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.0.0/dist';

  it('already allows the onnxruntime-web loader and wasm from jsDelivr', () => {
    expect(allowingSource(directiveSources(csp, 'script-src'), `${ortBase}/ort-wasm-simd-threaded.mjs`)).toBeDefined();
    expect(allowingSource(directiveSources(csp, 'connect-src'), `${ortBase}/ort-wasm-simd-threaded.wasm`)).toBeDefined();
  });

  it('allows model files self-hosted under public/ (model files only, never a clip)', () => {
    expect(directiveSources(csp, 'connect-src')).toContain("'self'");
    expect(sourceAllows('https://www.shiftup.club', 'https://www.shiftup.club/models/rtmw/rtmw-m.onnx')).toBe(true);
  });

  it('does not allow Hugging Face yet: fetching the models from there needs its hosts added and this test updated', () => {
    const connect = directiveSources(csp, 'connect-src');
    expect(allowingSource(connect, 'https://huggingface.co/Tau-J/RTMPose/resolve/main/rtmw-l.onnx')).toBeUndefined();
    expect(allowingSource(connect, 'https://cdn-lfs.hf.co/repos/model.onnx')).toBeUndefined();
  });

  it('keeps model hosts out of script-src, as for every other host', () => {
    const script = directiveSources(csp, 'script-src');
    expect(allowingSource(script, 'https://huggingface.co/x.onnx')).toBeUndefined();
    expect(script).not.toContain('https:');
    expect(script).not.toContain('*');
  });

  it('is the batting read for every upload, and keeps its external URLs in far-pipeline.ts', () => {
    expect(analyseSource).toMatch(/readFarClip\(/);
    expect(analyseSource).not.toMatch(/farRequested/);
    expect(analyseSource).not.toMatch(/far=1/);
    expect(analyseSource).not.toMatch(/onnxruntime/);
    const far = readFileSync(join(root, 'src/lib/analysis/far-pipeline.ts'), 'utf8');
    for (const { name, url } of externalUrlConstants(far)) {
      const needs: { directive: Directive; url: string }[] = [];
      if (name === 'FAR_ORT_WASM_URL') {
        needs.push({ directive: 'script-src', url: `${url}ort-wasm-simd-threaded.mjs` });
        needs.push({ directive: 'connect-src', url: `${url}ort-wasm-simd-threaded.wasm` });
      } else needs.push({ directive: 'connect-src', url });
      for (const need of needs) expect({ need, source: allowingSource(directiveSources(csp, need.directive), need.url) }).toEqual({ need, source: expect.any(String) });
    }
    expect(externalUrlConstants(far).map((c) => c.name)).toEqual(['FAR_ORT_WASM_URL']);
    // the batter is found and read by the RTM models served from this site
    expect(far).toMatch(/FAR_POSE_MODEL_PATH = '\/api\/models\/rtmpose-m'/);
    expect(far).toMatch(/FAR_DETECTOR_MODEL_PATH = '\/api\/models\/rtmdet-person'/);
  });
});
