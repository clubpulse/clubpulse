'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';

type Bridge = { postMessage: (msg: string) => void };

function nativeBridge(): Bridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { ReactNativeWebView?: Bridge };
  return w.ReactNativeWebView ?? null;
}

export function DownloadReportButton({ href, filename, label = 'Download report' }: { href: string; filename: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(href, { credentials: 'include' });
      if (!res.ok) {
        const body = await res.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? 'Could not prepare the report.');
      }
      const blob = await res.blob();
      const bridge = nativeBridge();
      if (bridge) {
        const buf = await blob.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
        bridge.postMessage(JSON.stringify({ type: 'report:file', filename, mime: 'application/pdf', base64: btoa(binary) }));
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not prepare the report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <button type="button" onClick={() => void run()} disabled={busy} className="v8-btn" data-variant="primary" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, padding: '0 16px', border: 0, borderRadius: 6, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, cursor: busy ? 'wait' : 'pointer' }}>
        <Download aria-hidden size={18} />
        {busy ? 'Preparing report' : label}
      </button>
      {error && <p role="alert" style={{ margin: 0, fontSize: 13 }}>{error}</p>}
    </div>
  );
}
