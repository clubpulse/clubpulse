import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '../..');
const configSource = readFileSync(join(root, 'next.config.ts'), 'utf8');
const analyseSource = readFileSync(join(root, 'src/components/analyse/AnalyseClient.tsx'), 'utf8');

/** Host sources MediaPipe actually requests from a FilesetResolver base URL. useModule is false. */
const WASM_SCRIPTS = ['vision_wasm_internal.js', 'vision_wasm_nosimd_internal.js'];
const WASM_BINARIES = ['vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.wasm'];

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

/** Requests FilesetResolver.forVisionTasks and modelAssetPath make for one constant. */
function requestsFor(name: string, url: string, source: string): { directive: Directive; url: string }[] {
  const needs: { directive: Directive; url: string }[] = [];
  const base = url.replace(/\/$/, '');
  if (new RegExp(`forVisionTasks\\(\\s*${name}\\s*\\)`).test(source)) {
    for (const file of WASM_SCRIPTS) needs.push({ directive: 'script-src', url: `${base}/${file}` });
    for (const file of WASM_BINARIES) needs.push({ directive: 'connect-src', url: `${base}/${file}` });
  }
  if (new RegExp(`modelAssetPath:\\s*${name}\\b`).test(source)) {
    needs.push({ directive: 'connect-src', url });
  }
  return needs;
}

describe('report-only CSP and /analyse MediaPipe URLs', () => {
  it('matches host sources the way a browser would', () => {
    const script = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm/vision_wasm_internal.js';
    expect(sourceAllows('https://cdn.jsdelivr.net', script)).toBe(true);
    expect(sourceAllows('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm/', script)).toBe(true);
    expect(sourceAllows('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm', script)).toBe(false);
    expect(sourceAllows('https://storage.googleapis.com', 'https://storage.googleapis.com/mediapipe-models/x.task')).toBe(true);
    expect(sourceAllows('https://cdn.jsdelivr.net', 'https://storage.googleapis.com/x')).toBe(false);
    expect(sourceAllows('https:', script)).toBe(true);
    expect(sourceAllows("'self'", script)).toBe(false);
    expect(sourceAllows('*', script)).toBe(true);
    expect(sourceAllows('https://*.supabase.co', 'https://abc.supabase.co/rest/v1/x')).toBe(true);
    expect(sourceAllows('https://*.supabase.co', 'https://supabase.co/rest/v1/x')).toBe(false);
  });

  it('allows every external URL constant AnalyseClient actually requests', () => {
    const csp = contentSecurityPolicy(configSource);
    const constants = externalUrlConstants(analyseSource);
    expect(constants.length).toBeGreaterThan(0);

    const covered: string[] = [];
    for (const constant of constants) {
      const needs = requestsFor(constant.name, constant.url, analyseSource);
      if (needs.length === 0) {
        throw new Error(`${constant.name} (${constant.url}) is an external URL with no CSP request mapping`);
      }
      for (const need of needs) {
        const source = allowingSource(directiveSources(csp, need.directive), need.url);
        expect({ url: need.url, directive: need.directive, source }).toEqual({
          url: need.url,
          directive: need.directive,
          source: expect.stringContaining(new URL(need.url).hostname),
        });
        covered.push(`${need.directive} ${need.url}`);
      }
      if (/^https:\/\/storage\.googleapis\.com\//.test(constant.url)) {
        expect(allowingSource(directiveSources(csp, 'script-src'), constant.url)).toBeUndefined();
      }
    }

    expect(covered).toEqual(expect.arrayContaining([
      expect.stringContaining('script-src https://cdn.jsdelivr.net/'),
      expect.stringContaining('connect-src https://cdn.jsdelivr.net/'),
      expect.stringContaining('connect-src https://storage.googleapis.com/'),
    ]));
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

  it('already allows the onnxruntime-web loader and wasm from the same jsDelivr host MediaPipe uses', () => {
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

  it('keeps model hosts out of script-src, as it does for storage.googleapis.com', () => {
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
      if (name === 'FAR_WASM_URL') {
        for (const file of WASM_SCRIPTS) needs.push({ directive: 'script-src', url: `${url}/${file}` });
        for (const file of WASM_BINARIES) needs.push({ directive: 'connect-src', url: `${url}/${file}` });
      } else if (name === 'FAR_ORT_WASM_URL') {
        needs.push({ directive: 'script-src', url: `${url}ort-wasm-simd-threaded.mjs` });
        needs.push({ directive: 'connect-src', url: `${url}ort-wasm-simd-threaded.wasm` });
      } else needs.push({ directive: 'connect-src', url });
      for (const need of needs) expect({ need, source: allowingSource(directiveSources(csp, need.directive), need.url) }).toEqual({ need, source: expect.any(String) });
    }
    expect(externalUrlConstants(far).map((c) => c.name)).toEqual(
      ['FAR_WASM_URL', 'FAR_PERSON_MODEL_URL', 'FAR_ORT_WASM_URL']);
    // the batter is found and read by the RTM models served from this site, not by a MediaPipe model
    expect(far).not.toMatch(/pose_landmarker|heavyBackend|mediapipe-heavy/);
    expect(far).toMatch(/FAR_POSE_MODEL_PATH = '\/api\/models\/rtmpose-m'/);
    expect(far).toMatch(/FAR_DETECTOR_MODEL_PATH = '\/api\/models\/rtmdet-person'/);
  });
});
