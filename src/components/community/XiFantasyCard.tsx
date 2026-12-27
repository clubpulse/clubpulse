'use client';

import type { MouseEvent } from 'react';
import { AppIcon } from '@/components/app/AppIcon';
import { xiOpenMessage } from '@/lib/xi/launch-bridge';

type AppWindow = Window & { ReactNativeWebView?: { postMessage: (m: string) => void } };

/**
 * Community entry to The XI fantasy cricket site. One Lime button. On the web it opens The XI in a new tab through
 * /api/xi/launch (which signs the person in). Inside the phone app it asks for the sign-in link as JSON and hands it
 * to the app, which opens its in-app browser. Same card, same words on both.
 */
export function XiFantasyCard() {
  function open(e: MouseEvent<HTMLAnchorElement>) {
    const bridge = (window as AppWindow).ReactNativeWebView;
    if (!bridge) return; // web: the link opens a new tab
    e.preventDefault();
    fetch('/api/xi/launch?format=json', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { launch_url?: string } | null) => {
        if (j?.launch_url) bridge.postMessage(xiOpenMessage(j.launch_url));
      })
      .catch(() => undefined);
  }

  return (
    <div className="app-card" style={{ border: '1px solid rgba(198,255,26,0.28)', borderRadius: '16px', padding: '16px', gap: '10px', background: '#121A36' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <AppIcon name="flame" size={22} style={{ color: '#94A3B8' }} />
        <span style={{ fontFamily: 'var(--font-display, inherit)', fontWeight: 800, fontSize: '18px', lineHeight: 1.2 }}>The XI Fantasy</span>
      </div>
      <span style={{ fontSize: '13px', lineHeight: 1.45, color: 'rgba(255,255,255,0.75)' }}>
        Pick your team, join contests and play for the week. Contest play earns SHIFTUP Scores.
      </span>
      <a
        href="/api/xi/launch"
        target="_blank"
        rel="noopener"
        onClick={open}
        style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', alignSelf: 'flex-start',
          minHeight: '44px', padding: '0 20px', borderRadius: '999px', background: '#C6FF1A', color: '#0A1024',
          fontWeight: 700, fontSize: '15px', textDecoration: 'none',
        }}
      >
        Open The XI
        <AppIcon name="arrow" size={16} />
      </a>
    </div>
  );
}
