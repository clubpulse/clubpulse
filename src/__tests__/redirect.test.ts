import { safeRedirect } from '@/lib/utils/redirect';

describe('safeRedirect', () => {
  it('keeps an ordinary path, including a query', () => {
    expect(safeRedirect('/join/abc?x=1')).toBe('/join/abc?x=1');
    expect(safeRedirect('/dashboard')).toBe('/dashboard');
    expect(safeRedirect('/')).toBe('/');
    expect(safeRedirect('/join/abc?x=hello%20world')).toBe('/join/abc?x=hello%20world');
  });

  it('rejects an empty value and anything that is not a same-site path', () => {
    expect(safeRedirect(null)).toBe('/dashboard');
    expect(safeRedirect('')).toBe('/dashboard');
    expect(safeRedirect('https://evil.example')).toBe('/dashboard');
    expect(safeRedirect('//evil.example')).toBe('/dashboard');
    expect(safeRedirect('/\\evil.example')).toBe('/dashboard');
    expect(safeRedirect('///evil.example')).toBe('/dashboard');
  });

  it('rejects the tab bypass and the other characters browsers strip or fold', () => {
    const bypasses = [
      '/\t/evil.example',
      '/\n/evil.example',
      '/\r/evil.example',
      '/\u000b/evil.example',
      '/\u0000/evil.example',
      '/ /evil.example',
      '/\u00a0/evil.example',
      '/%09/evil.example',
      '/%0a/evil.example',
      '/%0d%0aSet-Cookie:%20x=1',
      '/%2f%2fevil.example',
      '/%5c%5cevil.example',
      '/%252f%252fevil.example',
      '/%09%2fevil.example',
    ];
    for (const value of bypasses) expect(safeRedirect(value)).toBe('/dashboard');
  });

  it('uses the caller fallback', () => {
    expect(safeRedirect('//evil.example', '/pricing')).toBe('/pricing');
  });
});
