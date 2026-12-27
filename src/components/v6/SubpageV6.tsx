/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useRef, useState } from 'react';
import { A } from './A';
import { V6Nav } from './V6Nav';
import { V6Footer } from './V6Footer';
import { SUSite } from './site-content';
import { renderSubpage } from './subpage.template';
import { initMotion } from './motion';
import './v6.css';

/** One pillar or role page: the design's Subpage template, driven by the same content data and engine as Home. */
export default function SubpageV6({ page }: { page: string }) {
  const [st, setSt] = useState({ wide: true, mobile: false, vw: 1440, appTab: 0, ready: false });
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => setSt((p) => ({ ...p, wide: window.innerWidth >= 1060, mobile: window.innerWidth <= 768, vw: window.innerWidth, ready: true }));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!st.ready) return;
    const root = rootRef.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    const m = initMotion(root);
    return () => m.destroy();
  }, [st.ready, page]);

  const s = st;
  const D = SUSite.pages;
  const key = D[page] ? page : 'analysis';
  const pg = D[key];
  const T = pg.screens || [];
  const c = Math.min(s.appTab, Math.max(0, T.length - 1));
  const w72 = 'rgba(255,255,255,.72)';
  const go = (i: number) => () => setSt((p) => ({ ...p, appTab: i }));
  const pr = pg.priceRole ? SUSite.pricingFor(pg.priceRole) : { cols: 4, cards: [], foot: [] };

  const vals = {
    photoPos: pg.photoPos || '50% 50%',
    key, pg,
    heroTextCol: s.wide ? '1 / span 6' : '1 / -1', heroImgCol: s.wide ? '8 / span 5' : '1 / -1',
    col5: s.wide ? '1 / span 5' : '1 / -1', col7: s.wide ? '6 / span 7' : '1 / -1',
    ctaCol: s.wide ? '9 / span 4' : '1 / -1', ctaAlign: s.wide ? 'flex-end' : 'stretch', ctaW: s.mobile ? '100%' : 'auto',
    stepCols: s.mobile ? '1fr' : 'repeat(' + ((pg.steps || []).length || 3) + ',minmax(0,1fr))',
    benefitCols: s.mobile ? '1fr' : (s.wide ? 'repeat(' + Math.min(4, (pg.benefits || []).length || 4) + ',minmax(0,1fr))' : 'repeat(2,minmax(0,1fr))'),
    roleCols: s.mobile ? '1fr' : 'repeat(3,minmax(0,1fr))',
    planCols: s.mobile ? '1fr' : (s.wide ? 'repeat(' + pr.cols + ',minmax(0,1fr))' : 'repeat(2,minmax(0,1fr))'),
    phoneZoom: s.vw < 440 ? String(Math.max(0.7, (s.vw - 64) / 380).toFixed(3)) : '1',
    safetyPoints: ['The Community is open to adult players on the web. It is not yet open to under-18s.', 'Any future opening to under-18s would depend on parental verification and safeguarding approval.', 'Under-18s are kept out of adult spaces.'],
    plans: pr.cards, planFoot: pr.foot,
    appTabs: T.map((t: any, i: number) => { const on = i === c; return { n: '0' + (i + 1), label: t.label, color: t.color, desc: t.desc, hud: t.hud, sel: String(on), go: go(i), fg: on ? 'var(--su-white)' : w72, numFg: on ? t.color : w72, dotO: on ? 1 : 0, rows: on ? '1fr' : '0fr' }; }),
    screens: T.map((t: any, i: number) => { const on = i === c; return { blocks: t.blocks, o: on ? 1 : 0, t: on ? 'none' : (i < c ? 'translateY(-16px)' : 'translateY(16px)'), pe: on ? 'auto' : 'none', hidden: String(!on) }; }),
    phoneTabs: pg.phoneNav
      ? pg.phoneNav.map((n: any) => { const on = n.idx ? n.idx.includes(c) : n.on; const tgt = n.idx ? n.idx[0] : (n.on ? 0 : null); return { label: n.label, short: n.short, d: n.d, go: tgt != null ? go(tgt) : () => {}, fg: on ? '#C6FF1A' : w72 }; })
      : T.map((t: any, i: number) => ({ label: t.label, short: t.short, d: t.d, go: go(i), fg: i === c ? t.color : w72 })),
    phoneTabCount: String(pg.phoneNav ? pg.phoneNav.length : (T.length || 1)),
  };

  const C = {
    A,
    SiteNav: () => <V6Nav current={key} />,
    SiteFooter: () => <V6Footer />,
  };
  return <div ref={rootRef} className="v6">{renderSubpage(vals, C)}</div>;
}
