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
 *
 * The container is mounted through a callback ref. Sign-up only renders the widget on step 2, so an effect
 * that runs while the ref is still null would never paint the check, and going Back then forward has to
 * mount it again.
 */
export function useCaptcha() {
  const [token, setToken] = useState<string | null>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const container = useRef<HTMLDivElement | null>(null);

  const removeWidget = useCallback(() => {
    const id = widgetId.current;
    if (!id) return;
    widgetId.current = undefined;
    window.turnstile?.remove(id);
  }, []);

  const mount = useCallback(() => {
    if (!SITE_KEY || !container.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(container.current, {
      sitekey: SITE_KEY,
      callback: (value: string) => setToken(value),
      'expired-callback': () => setToken(null),
      'error-callback': () => setToken(null),
    });
  }, []);

  // Called when the div attaches, and with null when it detaches (step 2, Back, step 2 again).
  const setContainer = useCallback((node: HTMLDivElement | null) => {
    container.current = node;
    if (node) {
      mount();
      return;
    }
    removeWidget();
    setToken(null);
  }, [mount, removeWidget]);

  useEffect(() => {
    if (!SITE_KEY) return;
    if (window.turnstile) {
      mount();
      return () => removeWidget();
    }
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
      removeWidget();
    };
  }, [mount, removeWidget]);

  const reset = useCallback(() => {
    setToken(null);
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }, []);

  const widget = SITE_KEY ? <div ref={setContainer} className="flex justify-center" /> : null;
  return { token, widget, reset, required: Boolean(SITE_KEY) };
}
