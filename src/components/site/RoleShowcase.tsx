'use client';

import { useState } from 'react';
import { BlockView, Icon } from '@/components/site/PhoneMock';
import type { PageContent } from '@/lib/marketing/site-content';

/** App showcase for role and pillar pages: numbered tab list on the left (the open tab expands), a large phone on the right. */
export function RoleShowcase({ page }: { page: PageContent }) {
  const [i, setI] = useState(0);
  const screens = page.screens;
  const s = screens[i] ?? screens[0];
  const nav: { label: string; d: string; idx?: number[]; on?: boolean }[] = page.phoneNav ?? screens.map((x, n) => ({ label: x.short, d: x.d, idx: [n] }));
  return (
    <div className="su-coach-show">
      <div>
        <div role="tablist" aria-label="App screens" className="su-coach-tabs">
          {screens.map((sc, n) => {
            const on = n === i;
            return (
              <div key={sc.label} className="su-coach-tab-row">
                <button role="tab" aria-selected={on} aria-controls={`coach-panel-${n}`} onClick={() => setI(n)} className="su-coach-tab" style={{ color: on ? '#fff' : 'rgba(255,255,255,.72)' }}>
                  <span className="su-coach-tab-n" style={{ color: on ? sc.color : undefined }}>{String(n + 1).padStart(2, '0')}</span>
                  <span style={{ flex: 1 }}>{sc.label}</span>
                  <span className="su-coach-dot" style={{ background: sc.color, opacity: on ? 1 : 0 }} />
                </button>
                <div className="su-coach-open" style={{ gridTemplateRows: on ? '1fr' : '0fr' }}>
                  <div id={`coach-panel-${n}`} role="tabpanel" style={{ overflow: 'hidden' }} aria-hidden={!on}>
                    <p style={{ margin: 0, padding: '0 0 18px 38px', fontSize: 16, lineHeight: 1.5, color: 'rgba(255,255,255,.8)', maxWidth: '40ch' }}>{sc.desc}</p>
                    {sc.hud?.length ? (
                      <div className="su-keep" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '0 0 22px 38px' }}>
                        {sc.hud.map((h) => (
                          <span key={h.l} style={{ display: 'inline-flex', flexDirection: 'column', gap: 2, padding: '10px 14px', borderRadius: 12, background: 'rgba(10,16,36,.7)', border: '1px solid rgba(255,255,255,.12)' }}>
                            <span className="su-eyebrow" style={{ color: 'rgba(255,255,255,.72)' }}>{h.l}</span>
                            <span style={{ fontSize: 18, fontWeight: 600, color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' }}>{h.v}</span>
                          </span>
                        ))}
                        <span className="su-eyebrow" style={{ alignSelf: 'center', color: 'rgba(255,255,255,.72)' }}>Illustrative</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {page.film ? (
          <div className="su-keep" style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="su-eyebrow" style={{ color: 'rgba(255,255,255,.72)' }}>How to film</span>
            <img src="/site/media/how-to-film.png" alt="How to film: phone on a tripod, level at chest height, side on, with the whole bowling action in frame" style={{ width: '100%', aspectRatio: '3 / 2', objectFit: 'cover', display: 'block', borderRadius: 16 }} />
          </div>
        ) : null}
      </div>
      <div className="su-coach-stage">
        <div className="su-coach-phone" aria-label={`${s.label} screen preview`}>
          <div className="su-coach-screen">
            <div className="su-coach-status"><span>9:41</span><span className="su-coach-notch" /><span className="su-coach-batt" /></div>
            <div className="su-coach-body">{s.blocks.map((b, n) => <BlockView key={`${i}-${n}`} b={b} />)}</div>
            <div className="su-coach-nav" style={{ gridTemplateColumns: `repeat(${nav.length},1fr)` }}>
              {nav.map((n) => {
                const on = n.idx ? n.idx.includes(i) : !!n.on;
                const tgt = n.idx?.[0];
                return (
                  <button key={n.label} aria-label={n.label} onClick={() => { if (tgt != null) setI(tgt); }} style={{ color: on ? s.color : 'rgba(255,255,255,.72)' }}>
                    <Icon d={n.d} size={20} />{n.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
