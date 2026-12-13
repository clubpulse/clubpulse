'use client';
/* eslint-disable @typescript-eslint/no-explicit-any -- block shapes come from the design export JSON */

import { useState } from 'react';
import { asset, type Block, type PageContent } from '@/lib/marketing/site-content';

export const Icon = ({ d, size = 16, color = 'currentColor' }: { d: string; size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

function Row({ r }: { r: any }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 10, background: r.bg ?? '#121A36', border: `1px solid ${r.border ?? 'rgba(255,255,255,.1)'}` }}>
      <span style={{ width: 28, height: 28, borderRadius: 8, background: r.tint, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon d={r.icon} size={14} color={r.color} /></span>
      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
        <span style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#fff' }}>{r.text}</span>
        <span style={{ display: 'block', fontSize: 9.5, color: 'rgba(255,255,255,.72)' }}>{r.sub}</span>
      </span>
      {r.tag ? <span style={{ fontSize: 9, fontWeight: 700, color: r.color, textAlign: 'left' }}>{r.tag}</span> : null}
    </div>
  );
}

export function BlockView({ b }: { b: Block }) {
  const k: React.CSSProperties = { textAlign: 'left' };
  if (b.isTitle) return <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...k }}><b style={{ fontSize: 17, fontFamily: 'var(--font-syne)', fontWeight: 800 }}>{b.text}</b>{b.chip ? <span style={{ fontSize: 10, fontWeight: 700, color: '#C6FF1A' }}>{b.chip}</span> : null}</div>;
  if (b.isHeader) return <div style={{ display: 'flex', justifyContent: 'space-between', ...k }}><span><span style={{ display: 'block', fontSize: 10, color: 'rgba(255,255,255,.72)' }}>{b.sub}</span><b style={{ fontSize: 18, fontFamily: 'var(--font-syne)' }}>{b.text}</b></span>{b.chip ? <b style={{ color: '#C6FF1A', fontSize: 12 }}>{b.chip}</b> : null}</div>;
  if (b.isSub) return <div style={{ fontSize: 11, color: 'rgba(255,255,255,.8)', ...k }}>{b.text}</div>;
  if (b.isPhoto || b.isRender3D) return <div style={{ aspectRatio: b.ratio ?? '17 / 10', borderRadius: 12, overflow: 'hidden', background: b.isRender3D ? 'linear-gradient(180deg,#14305a,#2d6a3f)' : '#121A36', position: 'relative' }}>{b.src ? <img src={asset(b.src)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div>;
  if (b.isCard || b.isLime || b.isProgress) {
    const c = b.color ?? '#C6FF1A';
    return <div style={{ padding: 10, borderRadius: 12, background: b.isLime ? '#C6FF1A' : '#121A36', color: b.isLime ? '#0A1024' : '#fff', border: `1px solid ${b.border ?? 'transparent'}`, ...k }}><span style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: '.08em', color: b.isLime ? '#0A1024' : c }}>{b.label}</span><b style={{ fontSize: 13 }}>{b.text}</b>{b.isProgress ? <div style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,.12)', marginTop: 6 }}><div style={{ width: b.pct, height: 5, borderRadius: 3, background: c }} /></div> : null}</div>;
  }
  if (b.isTiles || b.isSplit) return <div style={{ display: 'grid', gridTemplateColumns: `repeat(${b.items.length},1fr)`, gap: 6 }}>{b.items.map((i: any) => <div key={i.label} style={{ padding: 8, borderRadius: 10, background: '#121A36', ...k }}><span style={{ display: 'block', fontSize: 8.5, color: i.color ?? 'rgba(255,255,255,.72)', fontWeight: 700 }}>{i.label}</span><b style={{ fontSize: 11 }}>{i.text}</b></div>)}</div>;
  if (b.isRows) return <div style={{ display: 'grid', gap: 6 }}>{b.items.map((r: any, i: number) => <Row key={i} r={r} />)}</div>;
  if (b.isButton) return <div style={{ padding: '11px 0', borderRadius: 10, background: b.color, color: '#0A1024', fontWeight: 800, fontSize: 12, textAlign: 'center' }}>{b.text}</div>;
  if (b.isBubbles) return <div style={{ display: 'grid', gap: 6, ...k }}><div style={{ alignSelf: 'end', padding: 8, borderRadius: 10, background: '#C6FF1A', color: '#0A1024', fontSize: 11, fontWeight: 700 }}>{b.q}</div><div style={{ padding: 8, borderRadius: 10, background: '#121A36', fontSize: 11 }}>{b.a}</div></div>;
  if (b.isBars) return <div style={{ display: 'grid', gap: 7 }}>{b.items.map((i: any) => <div key={i.label} style={k}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10 }}><span>{i.label}</span><b>{i.text}</b></div><div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 3, marginTop: 3 }}>{i.segs.map((s: string, n: number) => <span key={n} style={{ height: 6, borderRadius: 3, background: s }} />)}</div></div>)}</div>;
  if (b.isCream) return <div style={{ padding: 10, borderRadius: 12, background: '#F0E2BE', color: '#0A1024', ...k }}><span style={{ display: 'block', fontSize: 9, fontWeight: 700, letterSpacing: '.08em', marginBottom: 6 }}>{b.label}</span>{b.items.map((i: any) => <div key={i.text} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 0', gap: 8 }}><span><b style={{ display: 'block', fontSize: 11 }}>{i.text}</b><span style={{ fontSize: 9, opacity: .72 }}>{i.sub}</span></span><span style={{ width: 34, height: 18, borderRadius: 9, background: i.track, position: 'relative', flex: 'none' }}><span style={{ position: 'absolute', top: 3, left: i.knob, width: 12, height: 12, borderRadius: 6, background: '#fff' }} /></span></div>)}</div>;
  if (b.isPost) return <div style={{ borderRadius: 12, overflow: 'hidden', background: '#121A36', ...k }}><img src={asset(b.src)} alt="" style={{ width: '100%', aspectRatio: '17/10', objectFit: 'cover', display: 'block' }} /><div style={{ padding: 8 }}><b style={{ fontSize: 11 }}>{b.who}</b><span style={{ display: 'block', fontSize: 10, color: 'rgba(255,255,255,.72)' }}>{b.what}</span></div></div>;
  return null;
}

/** Interactive phone with the design's screens. The tab bar picks which screen is showing. */
export function PhoneMock({ page }: { page: PageContent }) {
  const [i, setI] = useState(0);
  const s = page.screens[i] ?? page.screens[0];
  return (
    <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', alignItems: 'center' }}>
      <div>
        <div className="su-tabs" role="tablist" aria-label="App screens">
          {page.screens.map((sc, n) => (<button key={sc.label} role="tab" aria-selected={n === i} className="su-tab" onClick={() => setI(n)}>{sc.short}</button>))}
        </div>
        <h3 className="su-h2" style={{ marginTop: 24, fontSize: 'clamp(24px,2.6vw,36px)' }}>{s.label}</h3>
        <p className="su-lede" style={{ marginTop: 12 }}>{s.desc}</p>
        {s.hud?.length ? <div style={{ display: 'flex', gap: 24, marginTop: 20 }} className="su-keep">{s.hud.map((h) => (<div key={h.l}><div className="su-eyebrow">{h.l}</div><b style={{ fontSize: 18, color: s.color }}>{h.v}</b></div>))}</div> : null}
      </div>
      <div className="su-phone" aria-label={`${s.label} screen preview`}>
        <div className="su-phone-body">{s.blocks.map((b, n) => <BlockView key={n} b={b} />)}</div>
        <div className="su-phone-nav">{(page.phoneNav ?? page.screens.map((x, n): { label: string; d: string; idx?: number[]; on?: boolean } => ({ label: x.short, d: x.d, idx: [n] }))).map((n) => { const on = n.idx ? n.idx.includes(i) : !!n.on; return (<span key={n.label} style={{ color: on ? s.color : undefined }}><Icon d={n.d} size={15} />{n.label}</span>); })}</div>
      </div>
    </div>
  );
}
