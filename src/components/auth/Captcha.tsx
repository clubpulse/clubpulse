'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Turnstile = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};
declare global { interface Window { turnstile?: Turnstile } }

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/**
 * Turnstile check for the sign-in, sign-up and reset forms. With no site key set it renders nothing and
 * `required` is false, so the forms behave exactly as before. Pass `token` to Supabase as `captchaToken`
 * and call `reset()` after each attempt, because a token works once.
 */
export function useCaptcha() {
  const [token, setToken] = useState<string | null>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const container = useRef<HTMLDivElement | null>(null);

  const mount = useCallback(() => {
    if (!SITE_KEY || !container.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(container.current, {
      sitekey: SITE_KEY,
      callback: (value: string) => setToken(value),
      'expired-callback': () => setToken(null),
      'error-callback': () => setToken(null),
    });
  }, []);

  useEffect(() => {
    if (!SITE_KEY) return;
    if (window.turnstile) { mount(); return; }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = SCRIPT;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', mount);
    return () => {
      script?.removeEventListener('load', mount);
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [mount]);

  const reset = useCallback(() => {
    setToken(null);
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }, []);

  const widget = SITE_KEY ? <div ref={container} className="flex justify-center" /> : null;
  return { token, widget, reset, required: Boolean(SITE_KEY) };
}
