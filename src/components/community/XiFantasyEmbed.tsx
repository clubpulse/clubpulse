'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { isXiHttpsUrl } from '@/lib/xi/embed';
import { xiOpenMessage } from '@/lib/xi/launch-bridge';

type AppWindow = Window & { ReactNativeWebView?: { postMessage: (m: string) => void } };

const FRAME_TITLE = 'The XI Fantasy';
const subscribe = () => () => {};
const inNativeApp = () => typeof (window as AppWindow).ReactNativeWebView !== 'undefined';

/**
 * Full-height SHIFTUP card that holds The XI. On the website the signed handoff URL loads in an iframe.
 * Inside the phone app the same URL is handed to the native in-app view, because a nested frame is unreliable there.
 */
export function XiFantasyEmbed({ launchUrl, unavailable }: { launchUrl: string | null; unavailable?: string | null }) {
  const [loaded, setLoaded] = useState(false);
  const inApp = useSyncExternalStore(subscribe, inNativeApp, () => false);
  const frameUrl = launchUrl && isXiHttpsUrl(launchUrl) ? launchUrl : null;

  useEffect(() => {
    const bridge = (window as AppWindow).ReactNativeWebView;
    if (!bridge || !frameUrl) return;
    bridge.postMessage(xiOpenMessage(frameUrl));
  }, [frameUrl]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 'calc(100dvh - 220px)' }}>
      <div className="app-hide-in-app" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Link href="/community" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, color: 'rgba(255,255,255,0.82)', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>
          <ArrowLeft size={18} aria-hidden />
          Community
        </Link>
      </div>

      <section
        aria-label={FRAME_TITLE}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 'calc(100dvh - 280px)',
          background: '#0A1024',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            minHeight: 56,
            padding: '8px 14px',
            background: '#121A36',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display, inherit)', fontWeight: 800, fontSize: 18, lineHeight: 1.2 }}>The XI Fantasy</h1>
          <a
            href="/api/xi/launch"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              minHeight: 44,
              padding: '0 10px',
              color: 'rgba(255,255,255,0.78)',
              fontSize: 13,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Open in new tab
            <ExternalLink size={16} aria-hidden />
          </a>
        </header>

        <div style={{ position: 'relative', flex: 1, minHeight: 420, background: '#0A1024' }}>
          {unavailable || !frameUrl ? (
            <p style={{ margin: 0, padding: 24, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,0.75)' }}>
              {unavailable ?? 'The XI is not available right now.'}
            </p>
          ) : inApp ? (
            <p style={{ margin: 0, padding: 24, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,0.75)' }}>
              Opening The XI Fantasy.
            </p>
          ) : (
            <>
              {!loaded && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'grid',
                    placeItems: 'center',
                    background: '#0A1024',
                    color: 'rgba(255,255,255,0.72)',
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Loading The XI Fantasy
                </div>
              )}
              <iframe
                src={frameUrl}
                title={FRAME_TITLE}
                onLoad={() => setLoaded(true)}
                referrerPolicy="no-referrer"
                style={{ display: 'block', width: '100%', height: '100%', minHeight: 420, border: 0, background: '#0A1024' }}
              />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
