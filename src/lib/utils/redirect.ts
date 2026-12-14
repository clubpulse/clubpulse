// Only same-origin relative paths. Rejects anything that could leave the site once it is
// placed after our origin, including control characters and whitespace that browsers strip
// ("/\t/evil.example" becomes "//evil.example") and the percent-encoded forms of those.

const BASE = 'https://shiftup.club';

// C0 and C1 controls, DEL, whitespace, zero-width characters and bidi marks.
const UNSAFE = /[\u0000-\u001F\u007F-\u009F\s\u200B-\u200F\u2028-\u202F\u205F\u2060\u2066-\u2069\uFEFF]/;

function pathOnly(value: string): string {
  const query = value.indexOf('?');
  const hash = value.indexOf('#');
  let end = value.length;
  if (query >= 0) end = Math.min(end, query);
  if (hash >= 0) end = Math.min(end, hash);
  return value.slice(0, end);
}

function leavesSite(value: string): boolean {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return true;
  // Controls anywhere (a query can still split a Location header). Whitespace in the path:
  // browsers drop it, so "/ /evil.example" or "/\t/evil.example" becomes a scheme-relative URL.
  if (/[\u0000-\u001F\u007F-\u009F]/.test(value) || UNSAFE.test(pathOnly(value))) return true;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE || url.username || url.password) return true;
    if (!url.pathname.startsWith('/') || url.pathname.includes('\\')) return true;
  } catch {
    return true;
  }
  return false;
}

/** The raw value and each percent-decoding of it, up to three times. Stops if a step is not valid encoding. */
function decodedForms(value: string): string[] {
  const forms = [value];
  let current = value;
  for (let i = 0; i < 3; i++) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      break;
    }
    if (next === current) break;
    forms.push(next);
    current = next;
  }
  return forms;
}

export function safeRedirect(value: string | null | undefined, fallback = '/dashboard'): string {
  if (!value) return fallback;
  if (decodedForms(value).some(leavesSite)) return fallback;
  return value;
}
