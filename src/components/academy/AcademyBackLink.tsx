'use client';

// "Back to Academy" for the standalone website only. Inside the phone app the native header already has its own back button,
// so the link is left out there (the app's WebView exposes window.ReactNativeWebView).
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { ArrowLeft } from 'lucide-react';

const subscribe = () => () => {};
const inApp = () => typeof (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView !== 'undefined';

export function AcademyBackLink() {
  // Server snapshot is "in app" so nothing renders until the client knows; no flash of a duplicate link.
  const hidden = useSyncExternalStore(subscribe, inApp, () => true);
  if (hidden) return null;
  return (
    <Link href="/academy" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, color: '#C6FF1A', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>
      <ArrowLeft size={18} aria-hidden /> Academy
    </Link>
  );
}
