/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const, @typescript-eslint/no-unused-expressions */
// @ts-nocheck
/**
 * SHIFTUP v6 motion engine.
 *
 * A near-verbatim port of the design's `shiftup-motion-v6.js` (lerp smooth scroll, split-text reveals, word-grid preloader,
 * scroll choreography, hero symbol, footer physics). The choreography, timings and easings are unchanged.
 *
 * What differs from the design file, and only this:
 *  1. The design scrolls an inner `#scroll-container`; the live site scrolls the window, so every scrollTop read/write
 *     goes through getY/setY/maxY and ScrollTrigger uses the window scroller.
 *  2. `init` returns a `destroy` that undoes everything (listeners, ticker, tweens, split text), so React can mount/unmount.
 *  3. The preloader is no longer suppressed for the rest of the session: it plays once per eligible entry (the host remounts the page and calls
 *     initMotion again for each), and the skip control is armed as soon as the engine starts, before the libraries have loaded.
 *  4. Libraries come from npm (dynamic import) instead of CDN script tags.
 *  5. Ctrl+wheel (pinch zoom) is not hijacked, and the scroll limit is read live so late-loading images cannot strand it.
 */
import { DESKTOP_MIN_WIDTH, PRELOADER_HARD_CAP_MS } from '@/components/site/motion/gates';

const wait = (t: number) => new Promise<void>((r) => setTimeout(r, t));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const getY = () => window.scrollY || document.documentElement.scrollTop || 0;
const setY = (v: number) => window.scrollTo(0, v);
const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
const lockScroll = (on: boolean) => { document.documentElement.style.overflow = on ? 'hidden' : ''; };

export type V6Motion = { destroy: () => void };

function finalState(root: HTMLElement, sc: HTMLElement, loader: HTMLElement | null) {
  if (loader) loader.remove();
  lockScroll(false);
  sc.style.opacity = '1';
  root.querySelectorAll<HTMLElement>('[data-hscroll]').forEach((w) => { w.style.height = 'auto'; });
  root.querySelectorAll<HTMLElement>('[data-hscroll-sticky]').forEach((s) => { s.style.position = 'static'; s.style.height = 'auto'; });
  root.querySelectorAll<HTMLElement>('[data-hscroll-track]').forEach((t) => { t.style.flexWrap = 'wrap'; t.style.width = 'auto'; });
  root.querySelectorAll<HTMLElement>('[data-roadmap-item]').forEach((m) => { m.style.opacity = '1'; });
  root.querySelectorAll<SVGPathElement>('[data-roadmap-path]').forEach((p) => { p.style.strokeDashoffset = '0'; });
  root.querySelectorAll<HTMLElement>('[data-a-h],[data-a-p],[data-a-t],[data-a-o]').forEach((e) => { e.style.opacity = '1'; e.style.transform = 'none'; });
  root.querySelectorAll<HTMLElement>('[data-a-l]').forEach((e) => { e.style.transform = 'none'; });
  root.querySelectorAll<HTMLElement>('[data-pillar-card]').forEach((e) => { e.style.opacity = '1'; e.style.transform = 'none'; });
  root.querySelectorAll<HTMLElement>('[data-hscroll-track] h2').forEach((h) => { h.style.whiteSpace = 'normal'; });
}

/**
 * Starts the engine. The returned handle exists immediately, so a component that unmounts mid-start can still cancel it.
 */
export function initMotion(root: HTMLElement, entryStart = 0): V6Motion {
  const ctl: any = { cancelled: false };
  run(root, ctl, entryStart)
    .catch((e) => {
      if (process.env.NODE_ENV !== 'production') console.error('[v6 motion]', e);
      /* Never leave a blank page: if anything failed, show the page as it is. */
      try { const sc = root.querySelector<HTMLElement>('#scroll-container'); if (sc && !ctl.cancelled) finalState(root, sc, root.querySelector<HTMLElement>('#loader')); } catch {}
    })
    // Whatever happened (finished, skipped, failed), the page must never be left with scrolling locked.
    .finally(() => { if (!ctl.cancelled) lockScroll(false); });
  return { destroy() { ctl.cancelled = true; ctl.destroy?.(); } };
}

async function run(root: HTMLElement, ctl: any, entryStart: number): Promise<void> {
  const t0 = performance.now();
  if ((root as any).__su) return;
  (root as any).__su = true;

  const undo: Array<() => void> = [];
  const on = (t: any, ev: string, fn: any, o?: any) => { t.addEventListener(ev, fn, o); undo.push(() => t.removeEventListener(ev, fn, o)); };
  const timeouts: number[] = [];
  const later = (fn: () => void, ms: number) => { const id = window.setTimeout(fn, ms); timeouts.push(id); return id; };

  const sc = root.querySelector<HTMLElement>('#scroll-container')!;
  const loader = root.querySelector<HTMLElement>('#loader');
  /* Skip is armed now, not when the preloader starts: the libraries and the hero symbol load first, and a visitor who clicks Skip during
     that wait must be skipped at once. Any pointer press or key press counts, as it always did. Removed again when the preloader takes over. */
  /* A press made before this engine started (while the page was still loading) was recorded by the inline guard in HomeStage; honour it once. */
  const w = window as unknown as { __suSkip?: boolean; __suEngine?: boolean };
  const earlySkip = { v: !!w.__suSkip };
  w.__suSkip = false;
  w.__suEngine = true;
  const markSkip = () => { earlySkip.v = true; };
  const skipBtn = loader?.querySelector('[data-skip]') ?? null;
  skipBtn?.addEventListener('click', markSkip);
  window.addEventListener('pointerdown', markSkip);
  window.addEventListener('keydown', markSkip);
  const disarmEarly = () => { skipBtn?.removeEventListener('click', markSkip); window.removeEventListener('pointerdown', markSkip); window.removeEventListener('keydown', markSkip); };
  undo.push(disarmEarly);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    disarmEarly();
    finalState(root, sc, loader);
    ctl.destroy = () => { (root as any).__su = false; };
    return;
  }
  const tweens: any[] = [];
  const splits: any[] = [];
  let P: any[] = [];
  ctl.destroy = () => {
    (root as any).__su = false;
    undo.splice(0).reverse().forEach((f) => { try { f(); } catch {} });
    timeouts.forEach((t) => clearTimeout(t));
    tweens.forEach((t) => { try { t.scrollTrigger?.kill(); t.kill(); } catch {} });
    /* Only this engine's own ScrollTriggers are killed (they belong to its tweens, above); triggers made by other components on the page are left alone. */
    splits.forEach((x) => { try { x.revert(); } catch {} });
    P.forEach((el) => { if (el.__orig != null) { el.innerHTML = el.__orig; el.style.textIndent = el.__ind; el.__revealed = false; } });
    lockScroll(false);
    delete (window as any).ss;
  };

  const [{ gsap: g0 }, { ScrollTrigger: ST }, { default: SplitType }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('split-type'),
  ]);
  if (ctl.cancelled) return;
  const keep = (t: any) => { if (t) tweens.push(t); return t; };
  const empty = (t: any) => t == null || (typeof t.length === 'number' && t.length === 0);
  const g: any = Object.assign(Object.create(g0), {
    to: (t: any, v: any) => (empty(t) ? null : keep(g0.to(t, v))),
    set: (t: any, v: any) => (empty(t) ? null : g0.set(t, v)),
    fromTo: (t: any, a: any, b: any) => (empty(t) ? null : keep(g0.fromTo(t, a, b))),
  });
  g.registerPlugin(ST);
  ctl.ST = ST;
  /* Smooth scroll is desktop only: wide enough, a fine pointer, and motion allowed (reduced motion returned above). */
  const desktop = () => innerWidth >= DESKTOP_MIN_WIDTH && matchMedia('(pointer:fine)').matches;
  sc.style.opacity = '0';

  /* smooth scroll */
  const ss = { current: 0, target: 0, fixed: true, enabled: false, max: 0 };
  (window as any).ss = { state: ss };
  let lastSet = 0;
  function setup() {
    ss.enabled = desktop();
    lockScroll(ss.fixed); /* native scrolling is only held back while the preloader plays */
    ss.max = maxY();
    ss.current = ss.target = clamp(getY(), 0, ss.max);
  }
  const push = (d: number) => { if (!ss.fixed) ss.target = clamp(ss.target + d, 0, maxY()); };
  on(window, 'wheel', (e: WheelEvent) => {
    if (!ss.enabled || e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    push(clamp(d, -120, 120) * 0.8);
  }, { passive: false });
  on(window, 'keydown', (e: KeyboardEvent) => {
    if (!ss.enabled || /input|textarea|select/i.test((e.target as HTMLElement).tagName)) return;
    const map: Record<string, number> = { ArrowDown: 240, ArrowUp: -240, PageDown: innerHeight, PageUp: -innerHeight, ' ': e.shiftKey ? -innerHeight : innerHeight, Home: -1e9, End: 1e9 };
    if (map[e.key] != null) { e.preventDefault(); push(map[e.key]); }
  });
  on(window, 'scroll', () => {
    if (ss.enabled && Math.abs(getY() - lastSet) > 2) { ss.current = ss.target = getY(); lastSet = getY(); }
  });
  on(window, 'resize', () => { setup(); hsize(); ST.refresh(); });

  /* scrollbar */
  const bar = root.querySelector<HTMLElement>('[data-scrollbar]');
  const thumb = root.querySelector<HTMLElement>('[data-scrollthumb]');
  let barT = 0;
  if (bar) bar.style.display = 'none'; /* the native scrollbar stays available, so the custom thumb is not needed */
  if (thumb && bar) {
    thumb.style.transition = 'width .2s ease, opacity .3s ease, border-radius .3s ease, background .3s ease';
    on(bar, 'mouseenter', () => { thumb.style.width = '10px'; thumb.style.background = 'var(--su-lime)'; thumb.style.opacity = '.7'; });
    on(bar, 'mouseleave', () => { thumb.style.width = '6px'; thumb.style.background = 'rgba(255,255,255,.7)'; });
  }

  /* split text */
  const H = [...root.querySelectorAll<any>('[data-a-h]')];
  H.forEach((el) => { el._s = new SplitType(el, { types: 'lines,words,chars', tagName: 'span', lineClass: 'e-line' }); splits.push(el._s); g.set(el._s.chars, { yPercent: 100, scaleY: 1.5, opacity: 0, transformOrigin: '50% 100%' }); });
  const wrapLines = (el: any) => {
    if (el.__orig == null) el.__orig = el.innerHTML; else el.innerHTML = el.__orig;
    const ind = el.__ind = el.getAttribute('data-indent') || '0px';
    el.style.textIndent = '0';
    const s = new SplitType(el, { types: 'lines', tagName: 'span', lineClass: 'e-line' });
    s.lines.forEach((l: any, k: number) => {
      l.style.textIndent = '0'; const i = document.createElement('span'); i.className = 'line-inner'; i.style.display = 'inline-block'; while (l.firstChild) i.appendChild(l.firstChild); l.appendChild(i); l.style.display = 'block'; l.style.overflow = 'hidden'; if (k === 0 && ind && ind !== '0px') i.style.paddingLeft = ind;
    });
  };
  P = [...root.querySelectorAll<any>('[data-a-p]')];
  const splitP = () => P.forEach((el) => { if (el.__revealed) return; wrapLines(el); g.set(el.querySelectorAll('.line-inner'), { yPercent: 100, opacity: 0 }); });
  splitP();
  let rsT = 0; on(window, 'resize', () => { clearTimeout(rsT); rsT = window.setTimeout(splitP, 150); });
  g.set(root.querySelectorAll('[data-a-t]'), { yPercent: 100, opacity: 0 });
  g.set(root.querySelectorAll('[data-a-l]'), { scaleX: 0, transformOrigin: 'left center' });
  g.set(root.querySelectorAll('[data-a-o]'), { opacity: 0 });

  function byChars(el: any, d = 0.5, st = 0.07, delay = 0, split?: any) {
    const lines = split ? split.lines : el._s.lines;
    lines.forEach((line: any) => {
      const ch = line.querySelectorAll('.char');
      g.to(ch, { yPercent: 0, scaleY: 1, duration: d, stagger: st, ease: 'back.out(2)', delay });
      g.to(ch, { opacity: 1, duration: d * 1.1, stagger: st, ease: 'back.out(2)', delay });
    });
  }
  function byLines(el: any, d = 1, st = 0.1, delay = 0) {
    const inn = el.querySelectorAll('.line-inner');
    if (el.__orig != null) el.__revealed = true;
    g.to(inn, { yPercent: 0, rotation: 0, duration: d, stagger: st, ease: 'power4.out', delay });
    g.to(inn, { opacity: 1, duration: d * 1.2, stagger: st, ease: 'power4.out', delay, onComplete: () => {
      if (el.__orig == null || !el.isConnected) return;
      el.innerHTML = el.__orig; el.style.textIndent = el.__ind;
    } });
  }
  function activate(scope: Element) {
    const q = (s: string) => [...scope.querySelectorAll<any>(s)].filter((e) => !e.__done && (e.__done = 1));
    const L = q('[data-a-l]'), T = q('[data-a-t]'), O = q('[data-a-o]');
    L.length && g.to(L, { scaleX: 1, duration: 1, ease: 'power1.inOut', stagger: 0.1 });
    T.length && g.to(T, { opacity: 1, yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.1 });
    O.length && g.to(O, { opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.1 });
    q('[data-a-h]').forEach((el, i) => byChars(el, 0.5, 0.07, i * 0.3));
    q('[data-a-p]').forEach((el, i) => byLines(el, 1, 0.1, (i + 1) * 0.7));
  }
  const views = [...root.querySelectorAll<any>('[data-in-view]')].filter((v) => !v.hasAttribute('data-hero'));

  /* nav */
  const nav = root.querySelector<HTMLElement>('[data-nav]');
  let navHidden = false;
  const showNav = (v: boolean) => { if (!nav || navHidden === !v) return; navHidden = !v; nav.style.transform = v ? 'none' : 'translateY(-100%)'; nav.style.opacity = v ? '1' : '0'; };
  if (nav) nav.style.transition = 'transform .5s ease, opacity .5s ease';
  on(window, 'mousemove', (e: MouseEvent) => { if (e.clientY <= 300) showNav(true); });
  root.querySelectorAll<HTMLElement>('[data-navlink]').forEach((a) => {
    const line = a.querySelector<HTMLElement>('[data-navline]'); if (!line) return;
    const E = 'cubic-bezier(.16,1,.3,1)';
    line.style.transition = `transform .5s ${E}, opacity .5s ${E}`;
    const rest = () => { line.style.transform = 'translateY(20px) rotate(10deg)'; line.style.opacity = '0'; };
    rest();
    on(a, 'mouseenter', () => { line.style.transform = 'none'; line.style.opacity = '1'; });
    on(a, 'mouseleave', rest);
    on(a, 'focus', () => { line.style.transform = 'none'; line.style.opacity = '1'; });
    on(a, 'blur', rest);
  });
  root.querySelectorAll<HTMLElement>('[data-anchor]').forEach((a) => on(a, 'click', (e: Event) => {
    const t = document.getElementById(a.getAttribute('data-anchor')!); if (!t) return;
    e.preventDefault();
    const y = clamp(t.getBoundingClientRect().top + getY(), 0, maxY());
    if (ss.enabled) g.to(ss, { target: y, duration: 1 }); else { const o = { v: getY() }; g.to(o, { v: y, duration: 1, onUpdate: () => setY(o.v) }); }
  }));

  /* bracket buttons */
  root.querySelectorAll<HTMLElement>('[data-btn]').forEach((b) => {
    const E = 'cubic-bezier(.16,1,.3,1)';
    const txt = b.querySelector<HTMLElement>('[data-btn-text]'), hv = b.querySelector<HTMLElement>('[data-btn-hover]'), ln = b.querySelector<HTMLElement>('[data-btn-line]'), tk = b.querySelector<HTMLElement>('[data-btn-ticker]');
    [txt, hv, ln].forEach((x) => x && (x.style.transition = `transform .5s ${E}, opacity .5s ${E}`));
    if (tk) tk.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 4000, iterations: Infinity });
    const onn = () => { txt!.style.transform = 'translateY(-110%)'; hv!.style.transform = 'translateY(0)'; ln!.style.transform = 'translateY(50px) rotate(10deg)'; ln!.style.opacity = '0'; };
    const off = () => { txt!.style.transform = 'none'; hv!.style.transform = 'translateY(110%)'; ln!.style.transform = 'none'; ln!.style.opacity = '1'; };
    off();
    on(b, 'mouseenter', onn); on(b, 'mouseleave', off); on(b, 'focus', onn); on(b, 'blur', off);
  });

  /* faq hover overlay */
  root.querySelectorAll<HTMLElement>('[data-faq-row]').forEach((r) => {
    const o = r.querySelector<HTMLElement>('[data-faq-overlay]'); if (!o) return;
    o.style.transition = 'height .8s cubic-bezier(.16,1,.3,1), border-radius .8s cubic-bezier(.16,1,.3,1)';
    on(r, 'mouseenter', () => { o.style.height = '100%'; o.style.borderRadius = '0'; });
    on(r, 'mouseleave', () => { o.style.height = '0'; o.style.borderRadius = '50% 50% 0 0'; });
  });

  /* section scale + cards stack */
  root.querySelectorAll('[data-section-scale]').forEach((el) => {
    if (!desktop()) return;
    g.fromTo(el, { scale: 0.88 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: '+=' + innerHeight, scrub: 0.1 } });
  });
  if (innerWidth >= 960) root.querySelectorAll('[data-cards-scale] [data-card]').forEach((c, i) => {
    g.fromTo(c, { y: 17 * (i * 2.4), scaleY: 1 + i * 0.07, transformOrigin: '50% 0%' }, { y: 0, scaleY: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom center', scrub: 0.1 } });
  });

  /* horizontal heading */
  const hw = root.querySelector<HTMLElement>('[data-hscroll]'), hs = root.querySelector<HTMLElement>('[data-hscroll-sticky]'), ht = root.querySelector<HTMLElement>('[data-hscroll-track]');
  let hchars: any[] = [], hOn = false;
  let hsplit: any = null;
  const backOut = g.parseEase('back.out(1.2)');
  function hsize() {
    if (!hw || !hs || !ht) return;
    hOn = innerWidth > 1060;
    const kids = [...ht.children] as HTMLElement[];
    /* the design re-renders its inline styles on resize; React won't, so remember the authored font size */
    kids.forEach((k: any) => { if (k.__fs === undefined) k.__fs = k.style.fontSize; });
    if (!hOn) {
      hw.style.height = 'auto'; hs.style.position = 'static'; hs.style.height = 'auto'; hs.style.padding = '15.625vw 0 0';
      Object.assign(ht.style, { transform: 'none', display: 'grid', gridTemplateColumns: innerWidth <= 768 ? '1fr' : 'repeat(4,minmax(0,1fr))', width: 'auto', gap: '24px', alignItems: 'start' });
      kids.forEach((k) => { if (k.tagName === 'H2') { k.style.gridColumn = '1 / -1'; k.style.whiteSpace = 'normal'; k.style.fontSize = 'clamp(48px,9vw,120px)'; } else { k.style.width = '100%'; } });
      hchars.forEach((c) => { c.el.style.transform = 'none'; c.el.style.opacity = '1'; });
      return;
    }
    hs.style.position = 'sticky'; hs.style.height = '100vh'; hs.style.padding = '0';
    Object.assign(ht.style, { display: 'flex', flexWrap: 'nowrap', width: 'max-content', transform: 'none', gap: '6vw', alignItems: 'center' });
    kids.forEach((k) => { if (k.tagName === 'H2') { k.style.gridColumn = ''; k.style.whiteSpace = 'nowrap'; k.style.fontSize = (k as any).__fs; } else { k.style.width = ''; } });
    hw.style.height = (ht.scrollWidth - (innerWidth - innerHeight)) + 'px';
    const tl = ht.getBoundingClientRect().left;
    hchars.forEach((c) => { c.x = c.el.getBoundingClientRect().left - tl; });
  }
  if (hw) {
    const hh = hw.querySelector<HTMLElement>('[data-hchars]');
    if (hh) { hsplit = new SplitType(hh, { types: 'words,chars', tagName: 'span' }); splits.push(hsplit); hchars = hsplit.chars.map((el: any) => ({ el, x: 0 })); }
    hsize();
  }

  /* roadmap */
  const rmw = root.querySelector<HTMLElement>('[data-roadmap]'), rmp = root.querySelector<SVGPathElement>('[data-roadmap-path]');
  const rmi = [...root.querySelectorAll<HTMLElement>('[data-roadmap-item]')];
  let rmL = 0;
  if (rmp) { rmL = rmp.getTotalLength(); rmp.style.strokeDasharray = String(rmL); rmp.style.strokeDashoffset = String(rmL); }
  rmi.forEach((m) => { m.style.opacity = '0'; m.style.transition = 'opacity .4s ease'; });
  const rmAt = [0.08, 0.3, 0.52, 0.74];

  /* marquee */
  const mq = root.querySelector<HTMLElement>('[data-marquee]'), mqi = root.querySelector<HTMLElement>('[data-marquee-icon]');
  let mt = 0, mdir = -1;
  if (mqi) mqi.style.transition = 'transform 10s linear';

  /* hero symbol */
  const glHold = root.querySelector<HTMLElement>('#gl');
  const shader = glHold ? await heroGL(glHold, g, on, undo) : null;
  if (ctl.cancelled) return;

  /* pill CTAs */
  root.querySelectorAll<HTMLElement>('[data-pill]').forEach((p) => {
    const a = p.querySelector<HTMLElement>('[data-pill-a]')!, b = p.querySelector<HTMLElement>('[data-pill-b]')!;
    const onn = () => { p.style.background = 'var(--su-lime-hover)'; a.style.transform = 'translate(100%,-100%)'; b.style.transform = 'none'; };
    const off = () => { p.style.background = 'var(--su-lime)'; a.style.transform = 'none'; b.style.transform = 'translate(-100%,100%)'; };
    on(p, 'mouseenter', onn); on(p, 'mouseleave', off); on(p, 'focus', onn); on(p, 'blur', off);
    on(p, 'pointerdown', () => { p.style.transform = 'scale(.97)'; }); ['pointerup', 'pointerleave'].forEach((ev) => on(p, ev, () => { p.style.transform = 'none'; }));
  });
  root.querySelectorAll<HTMLElement>('[data-faq-row]').forEach((r) => {
    const fb = r.querySelector<HTMLElement>('[data-faq-bar]'); if (!fb) return;
    on(r, 'mouseenter', () => { fb.style.transform = 'scaleY(1)'; });
    on(r, 'mouseleave', () => { fb.style.transform = 'scaleY(0)'; });
  });

  /* pillar tiles */
  const EZ = 'cubic-bezier(.16,1,.3,1)';
  const pcards = [...root.querySelectorAll<HTMLElement>('[data-pillar-card]')].map((c) => ({ c, img: c.querySelector<HTMLElement>('[data-pillar-photo]')!, frame: c.querySelector<HTMLElement>('[data-pillar-frame]')!, line: c.querySelector<HTMLElement>('[data-pillar-line]')!, icon: c.querySelector('[data-pillar-icon-path]'), acc: c.getAttribute('data-accent')!, s: 1.08, ts: 1, py: 0 }));
  pcards.forEach((p) => { p.c.style.opacity = '0'; p.c.style.transform = 'translateY(28px)'; });
  const pio = new IntersectionObserver((es) => {
    let n = 0;
    es.forEach((e) => { if (!e.isIntersecting) return; pio.unobserve(e.target); const p = pcards.find((q) => q.c === e.target); const d = n++ * 90;
      (e.target as HTMLElement).style.transition = `opacity .7s ${EZ} ${d}ms, transform .7s ${EZ} ${d}ms`; (e.target as HTMLElement).style.opacity = '1'; (e.target as HTMLElement).style.transform = 'none'; if (p) later(() => { p.ts = 1; }, d); });
  }, { threshold: 0.2 });
  undo.push(() => pio.disconnect());
  pcards.forEach((p) => {
    pio.observe(p.c);
    const onn = () => { p.ts = 1.04; p.frame.style.borderColor = p.acc; p.frame.style.boxShadow = '0 0 0 1px ' + p.acc; p.line.style.transform = 'scaleX(1)'; if (p.icon) g.fromTo(p.icon, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'expo.out' }); };
    const off = () => { p.ts = 1; p.frame.style.borderColor = ''; p.frame.style.boxShadow = 'none'; p.line.style.transform = 'scaleX(0)'; };
    on(p.c, 'mouseenter', onn); on(p.c, 'mouseleave', off); on(p.c, 'focus', onn); on(p.c, 'blur', off);
    on(p.c, 'touchstart', () => { p.c.style.transition = 'transform .15s ' + EZ; p.c.style.transform = 'scale(.985)'; }, { passive: true });
    on(p.c, 'touchend', () => { p.c.style.transform = 'none'; });
  });

  /* mini app cards */
  const minis = [...root.querySelectorAll<HTMLElement>('[data-mini-card]')];
  const playMini = (card: HTMLElement, delay: number) => {
    card.querySelectorAll('[data-mini-draw]').forEach((pth, i) => { const end = +pth.getAttribute('stroke-dashoffset')! || 0; g.fromTo(pth, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': end }, duration: 1.2, delay: delay + i * 0.15, ease: 'expo.out' }); });
    card.querySelectorAll('[data-mini-fill]').forEach((f, i) => g.fromTo(f, { scaleX: 0 }, { scaleX: 1, duration: 0.9, delay: delay + i * 0.08, ease: 'expo.out' }));
    card.querySelectorAll('[data-mini-rise]').forEach((f, i) => g.fromTo(f, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: delay + 0.1 + i * 0.12, ease: 'expo.out' }));
    card.querySelectorAll<HTMLElement>('[data-mini-count]').forEach((el) => { const t = +el.getAttribute('data-mini-count')!, o = { v: 0 }; g.to(o, { v: t, duration: 0.8, delay, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-GB'); } }); });
  };
  const mio = new IntersectionObserver((es) => { let n = 0; es.forEach((e) => { if (!e.isIntersecting) return; mio.unobserve(e.target); playMini(e.target as HTMLElement, (n++) * 0.08); }); }, { threshold: 0.3 });
  undo.push(() => mio.disconnect());
  minis.forEach((c) => {
    mio.observe(c);
    const inset = c.querySelector<HTMLElement>('[data-mini-inset]'), acc = c.getAttribute('data-accent')!;
    c.style.transition = (c.style.transition ? c.style.transition + ',' : '') + 'translate .5s ' + EZ;
    on(c, 'mouseenter', () => { c.style.translate = '0 -4px'; c.style.outlineColor = acc; if (inset) inset.style.transform = 'scale(1.025)'; });
    on(c, 'mouseleave', () => { c.style.translate = '0 0'; c.style.outlineColor = 'transparent'; if (inset) inset.style.transform = 'none'; });
  });

  /* footer physics */
  const fcan = root.querySelector<HTMLCanvasElement>('[data-physics]');
  const physicsOk = innerWidth >= DESKTOP_MIN_WIDTH && matchMedia('(pointer:fine)').matches;
  const phys = fcan && physicsOk ? await physics(fcan, on, undo, later) : null;
  if (ctl.cancelled) return;

  /* shared ticker */
  let lastY = 0;
  const tick = () => {
    if (ss.enabled) {
      const c = Math.round(lerp(ss.current, ss.target, 0.07) * 100) / 100;
      if (Math.abs(c - ss.current) > 0.005) { ss.current = c; setY(c); lastSet = c; }
    }
    const y = getY(), vel = y - lastY; lastY = y;
    if (vel > 0.5 && y > 200) showNav(false); else if (vel < -0.5) showNav(true);
    const mx = maxY();
    if (thumb && mx > 0) {
      const th = Math.max(40, innerHeight * innerHeight / document.documentElement.scrollHeight);
      thumb.style.height = th + 'px'; thumb.style.transform = `translateY(${(y / mx) * (innerHeight - th)}px)`;
      if (Math.abs(vel) > 0.3) { thumb.style.opacity = '.7'; clearTimeout(barT); barT = window.setTimeout(() => { thumb.style.opacity = '0'; }, 700); }
    }
    if (!ss.fixed) views.forEach((v) => {
      if (v.__act) return;
      const r = v.getBoundingClientRect(), th = parseFloat(v.getAttribute('data-in-view')) || 0.9;
      if (r.top <= innerHeight * th && r.bottom > 0) { v.__act = 1; activate(v); }
    });
    if (hOn && hw && ht) {
      const top = hw.getBoundingClientRect().top;
      const x = clamp(top, -(ht.scrollWidth - innerWidth), 0);
      ht.style.transform = `translate3d(${x}px,0,0)`;
      hchars.forEach((c, i) => {
        const sx = c.x + x, p = clamp((innerWidth - sx) / (innerWidth * 0.45) - (i > 1 ? 0.02 * i * 0.05 : 0), 0, 1);
        const e = backOut(p);
        c.el.style.transform = `translateY(${(1 - e) * 101}%)`; c.el.style.opacity = p;
      });
    }
    if (rmw && rmp) {
      const r = rmw.getBoundingClientRect();
      const p = clamp((innerHeight * 0.7 - r.top) / r.height, 0, 1);
      rmp.style.strokeDashoffset = String(rmL * (1 - p));
      rmi.forEach((m, i) => { m.style.opacity = p >= rmAt[i] ? '1' : '0'; });
    }
    if (mq) {
      if (Math.abs(vel) > 0.5) { const nd = vel > 0 ? -1 : 1; if (nd !== mdir) { mdir = nd; if (mqi) mqi.style.transform = `rotate(${360 * mdir}deg)`; } }
      mt += mdir + (-vel) / 100;
      const w = mq.scrollWidth / 2, dur = 80;
      let k = ((mt / 60) / dur) % 1; if (k > 0) k -= 1;
      mq.style.transform = `translate3d(${k * w}px,0,0)`;
    }
    const cta: any = root.querySelector('[data-sticky-cta]');
    if (cta) { const onC = innerWidth <= 768 && y > innerHeight * 0.9; if (cta.__on !== onC) { cta.__on = onC; cta.style.transform = onC ? 'translate(-50%,0)' : 'translate(-50%,140%)'; } }
    if (shader && y < innerHeight * 2) shader.frame();
    pcards.forEach((p) => {
      p.s += (p.ts - p.s) * 0.08;
      if (innerWidth >= 1060) { const r = p.c.getBoundingClientRect(); const k = hOn ? (r.left + r.width / 2 - innerWidth / 2) / innerWidth : (r.top + r.height / 2 - innerHeight / 2) / innerHeight; const ty = clamp(-k * 32, -16, 16); p.py += (ty - p.py) * 0.25; } else p.py = 0;
      p.img.style.transform = `translateY(${p.py.toFixed(2)}px) scale(${p.s.toFixed(4)})`;
    });
    if (phys) phys.tick();
  };
  g.ticker.add(tick);
  undo.push(() => g.ticker.remove(tick));

  /* hero entrance, shared by first load and replay */
  const heroIn = () => {
    const hero = root.querySelector('[data-hero]');
    if (!hero) return;
    [...hero.querySelectorAll<any>('[data-a-h]')].forEach((el, i) => { el.__done = 1; byChars(el, 0.5, 0.07, i * 0.3); });
    [...hero.querySelectorAll<any>('[data-a-p]')].forEach((el, i) => { el.__done = 1; byLines(el, 1, 0.1, (i + 1) * 0.7); });
    const t = hero.querySelectorAll('[data-a-t]'); g.to(t, { opacity: 1, yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.1 });
    const o = hero.querySelectorAll('[data-a-o]'); g.to(o, { opacity: 1, duration: 0.8, ease: 'power3.out' });
    const hl = hero.querySelectorAll('[data-a-l]'); g.to(hl, { scaleX: 1, duration: 1, ease: 'power1.inOut', delay: 0.4 });
  };
  /* preloader */
  setup();
  disarmEarly();
  const dotOv = await preload(loader, g, byChars, byLines, SplitType, () => ctl.cancelled, entryStart, earlySkip.v);
  if (ctl.cancelled) { dotOv?.remove(); return; }
  ss.fixed = false; setup();
  splitP();
  g.to(sc, { opacity: 1, duration: 0.5 });
  heroIn();
  /* The zoomed-out logo hands over to the live hero symbol: it fades while the hero's own symbol comes in underneath. */
  if (dotOv) g.to(dotOv, { opacity: 0, duration: 0.9, delay: 0.2, ease: 'power2.out', onComplete: () => dotOv.remove() });
  if (shader) shader.intro();
  const traj = root.querySelector('[data-hero-traj]');
  if (traj) g.fromTo(traj, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 1.6, delay: 0.4, ease: 'expo.out' });
  if (phys) phys.arm();
  ST.refresh();

}

async function preload(loader: HTMLElement | null, g: any, byChars: any, byLines: any, SplitType: any, isDead: () => boolean, entryStart: number, skippedEarly = false): Promise<HTMLElement | null> {
  if (!loader) return null;
  /* Skipped while the engine was still loading: no overlay animation at all, just the short fade to the hero. */
  if (skippedEarly) { g.killTweensOf(loader); await new Promise<void>((r) => g.to(loader, { opacity: 0, duration: 0.2, onComplete: r })); loader.remove(); return null; }
  let skipped = false;
  const btn = loader.querySelector('[data-skip]');
  const skip = () => { skipped = true; };
  if (btn) btn.addEventListener('click', skip);
  /* Any click or key press skips it as well. */
  window.addEventListener('pointerdown', skip); window.addEventListener('keydown', skip);
  const unhook = () => { btn?.removeEventListener('click', skip); window.removeEventListener('pointerdown', skip); window.removeEventListener('keydown', skip); };
  loader.querySelectorAll<HTMLElement>('[data-lcol]').forEach((el) => { el.style.display = 'none'; });

  /* The opening: Greatness (white) and Grassroots (lime) either side of the logo symbol. They multiply down the sides, then slide away and fade.
     The symbol breaks into smaller dots that fly out past the camera, and the hero is revealed behind them. About 5 seconds, one rAF timeline. */
  const vw = innerWidth, vh = innerHeight, narrow = vw < 700;
  const fs = narrow ? Math.max(17, vw * 0.062) : Math.max(26, Math.min(vw * 0.052, vh * 0.09, 84));
  const side = narrow ? vw * 0.26 : Math.max(120, Math.min(vw * 0.3, vh * 0.42, 380));
  const gap = fs * 0.5, ROWS = 7, MID = 3, TOTAL = 5000;
  const stage = document.createElement('div');
  stage.style.cssText = 'position:absolute;inset:0;overflow:hidden;z-index:1;pointer-events:none';
  loader.insertBefore(stage, loader.firstChild);
  const mk = (word: string, color: string, left: boolean) => Array.from({ length: ROWS }, (_, r) => {
    const w = document.createElement('div');
    w.style.cssText = `position:absolute;top:calc(50% + ${((r - MID) * fs * 1.12).toFixed(1)}px);transform:translateY(-50%);overflow:hidden;font-family:var(--font-display);font-weight:800;font-size:${fs}px;line-height:1.08;letter-spacing:-.02em;white-space:nowrap;color:${color};${left ? 'right' : 'left'}:calc(50% + ${(side / 2 + gap).toFixed(1)}px)`;
    const i = document.createElement('div'); i.textContent = word; i.style.cssText = 'will-change:transform,opacity;opacity:0';
    w.appendChild(i); stage.appendChild(w); return i;
  });
  const L = mk('Greatness', '#FFFFFF', true), Rr = mk('Grassroots', '#C6FF1A', false);

  let dots: Array<{ x: number; y: number; r: number; d: number; k: number; subs: SVGCircleElement[]; main: SVGCircleElement; a: number[] }> = [];
  let cx0 = 115, cy0 = 141, host: SVGSVGElement | null = null;
  try {
    const txt = await (await fetch('/brand/symbol_colour-on-dark.svg')).text();
    const wrap = document.createElement('div'); wrap.innerHTML = txt.replace(/<metadata[\s\S]*?<\/metadata>/, '');
    const src = wrap.querySelector('svg');
    if (src) {
      const NS = 'http://www.w3.org/2000/svg';
      const vb = src.viewBox.baseVal; cx0 = vb.x + vb.width / 2; cy0 = vb.y + vb.height / 2;
      host = document.createElementNS(NS, 'svg'); host.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.width} ${vb.height}`); host.setAttribute('aria-hidden', 'true');
      host.style.cssText = `position:absolute;left:calc(50% - ${side / 2}px);top:calc(50% - ${side / 2}px);width:${side}px;height:${side}px;overflow:visible`;
      const cs = [...src.querySelectorAll('circle')];
      cs.forEach((c, i) => {
        const mkc = (fill: string) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('fill', fill); e.setAttribute('r', '0'); host!.appendChild(e); return e; };
        const fill = c.getAttribute('fill') || '#fff';
        dots.push({ x: +c.getAttribute('cx')!, y: +c.getAttribute('cy')!, r: +c.getAttribute('r')!, d: (i / cs.length) * 0.7, k: Math.random(), main: mkc(fill), subs: [mkc(fill), mkc(fill), mkc(fill)], a: [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28] });
      });
      stage.appendChild(host);
    }
  } catch (e) {}

  const cl = (u: number) => Math.max(0, Math.min(1, u));
  const e3 = (u: number) => 1 - Math.pow(1 - u, 3), ei = (u: number) => u * u * u, eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const reach = Math.max(vw, vh) * 0.55;
  let faded = false;
  const draw = (ms: number) => {
    for (let r = 0; r < ROWS; r++) {
      const dist = Math.abs(r - MID);
      const inn = dist === 0 ? e3(cl((ms - 200) / 800)) : e3(cl((ms - 1500 - dist * 170) / 650));
      const out = ei(cl((ms - 2500 - dist * 70) / 900));
      const target = dist === 0 ? 1 : 1 - dist * 0.18;
      const o = inn * target * (1 - out), x = out * reach;
      const ty = (1 - inn) * 100;
      L[r].style.opacity = String(o); L[r].style.transform = `translate(${(-x).toFixed(1)}px,${ty.toFixed(1)}%)`;
      Rr[r].style.opacity = String(o); Rr[r].style.transform = `translate(${x.toFixed(1)}px,${ty.toFixed(1)}%)`;
    }
    const brk = cl((ms - 2500) / 2300);
    for (const d of dots) {
      const inn = e3(cl((ms - 100 - d.d * 700) / 600));
      const u = cl(brk * 1.3 - d.k * 0.3);
      const split = e3(cl(u / 0.25)), zoom = eio(cl((u - 0.12) / 0.88));
      const k = 1 + zoom * 22, rs = 1 + zoom * 13;
      const op = inn * (1 - cl((u - 0.6) / 0.4));
      const px = cx0 + (d.x - cx0) * k, py = cy0 + (d.y - cy0) * k;
      d.main.setAttribute('cx', px.toFixed(2)); d.main.setAttribute('cy', py.toFixed(2));
      d.main.setAttribute('r', (d.r * inn * (1 - split * 0.45) * rs).toFixed(2)); d.main.setAttribute('opacity', op.toFixed(2));
      d.subs.forEach((sc, j) => {
        const off = d.r * 2.1 * split * k * (0.8 + j * 0.25);
        sc.setAttribute('cx', (px + Math.cos(d.a[j]) * off).toFixed(2)); sc.setAttribute('cy', (py + Math.sin(d.a[j]) * off).toFixed(2));
        sc.setAttribute('r', (d.r * 0.5 * split * rs).toFixed(2)); sc.setAttribute('opacity', op.toFixed(2));
      });
    }
    if (!faded && ms >= 3500) { faded = true; g.to(loader, { backgroundColor: 'rgba(10,16,36,0)', duration: 1, ease: 'power2.inOut' }); }
  };
  const play = () => new Promise<void>((res) => {
    const t = performance.now();
    const tick = (now: number) => {
      if (skipped || isDead()) { res(); return; }
      const ms = now - t; draw(ms);
      if (ms >= TOTAL) { res(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  /* Hard cap, counted from the start of this entry (page start for a fresh document load, so a slow script load cannot stretch the overlay;
     the moment the page was entered for a return visit), but always leaving 0.5s so it never just blinks. */
  const cap = wait(Math.max(500, PRELOADER_HARD_CAP_MS - (performance.now() - entryStart))).then(skip);
  await Promise.race([play(), cap]);
  unhook();
  if (isDead()) return null;
  if (skipped) { g.killTweensOf(loader); await new Promise<void>((r) => g.to(loader, { opacity: 0, duration: 0.2, onComplete: r })); }
  loader.remove();
  return null;
}

async function heroGL(holder: HTMLElement, g: any, on: any, undo: Array<() => void>) {
  const img = holder.querySelector<HTMLImageElement>('[data-hero-symbol]'); if (!img) return null;
  let svg: SVGSVGElement | null = null;
  try {
    const txt = await (await fetch(img.getAttribute('src')!)).text();
    const wrap = document.createElement('div'); wrap.innerHTML = txt.replace(/<metadata[\s\S]*?<\/metadata>/, '');
    svg = wrap.querySelector('svg');
  } catch (e) {}
  const el: any = svg || img;
  if (svg) {
    svg.setAttribute('aria-hidden', 'true');
    svg.removeAttribute('width'); svg.removeAttribute('height');
    svg.style.cssText = img.style.cssText + ';overflow:visible';
    img.replaceWith(svg);
    undo.push(() => { try { svg!.replaceWith(img); } catch {} });
  }
  const vb = svg ? svg.viewBox.baseVal : null;
  const cx = vb ? vb.x + vb.width / 2 : 0, cy = vb ? vb.y + vb.height / 2 : 0, span = vb ? Math.max(vb.width, vb.height) / 2 : 1;
  const dots = svg ? [...svg.querySelectorAll('circle')].map((c) => {
    const x = +c.getAttribute('cx')!, y = +c.getAttribute('cy')!, r = +c.getAttribute('r')!;
    return { c, r, a: Math.atan2(y - cy, x - cx), d: Math.hypot(x - cx, y - cy) / span };
  }) : [];
  const st = { s: 0, rot: 0.5 * 57.3, o: 0, x: 0, y: 0, rz: 0 };
  const m = { tx: 0.5, ty: 0.5, x: 0.5, y: 0.5, vx: 0, vy: 0, px: 0.5, py: 0.5 };
  let off = 7.4; const t0 = performance.now();
  on(window, 'mousemove', (e: MouseEvent) => { m.tx = e.clientX / innerWidth; m.ty = e.clientY / innerHeight; });
  const apply = () => { el.style.transform = `translate(${st.x}px, ${st.y}px) rotate(${st.rot + st.rz}deg) scale(${st.s})`; el.style.opacity = st.o; };
  apply();
  return {
    intro() {
      g.to(st, { rot: 0, duration: 2, ease: 'back.inOut(2)' });
      g.to(st, { s: 1, duration: 1.5, ease: 'back.out(2)' });
      g.to(st, { o: 1, duration: 0.8, ease: 'power3.out' });
    },
    frame() {
      m.vx = (m.vx + (m.tx - m.x) * 0.3) * (1 - 0.14); m.vy = (m.vy + (m.ty - m.y) * 0.3) * (1 - 0.14);
      m.x += m.vx; m.y += m.vy;
      const speed = Math.hypot(m.x - m.px, m.y - m.py); m.px = m.x; m.py = m.y;
      off += speed * 100 / 30;
      const t = (performance.now() - t0) / 1000 * 0.8 + off;
      st.x += ((m.x - 0.5) * 60 - st.x) * 0.05; st.y += ((m.y - 0.5) * 50 - st.y) * 0.05;
      st.rz += (st.y / 400 + st.x / 200 - st.rz) * 0.05;
      const count = 3 + m.x * 3, bright = 1 + (1 - m.y) * 0.5;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const shape = Math.abs(Math.cos(d.a * count * 3 + t)) * Math.sin(d.a * count - t);
        const k = 1 + 0.38 * shape * (0.4 + d.d);
        d.c.setAttribute('r', (d.r * k).toFixed(2));
        (d.c as any).style.opacity = Math.min(1, (0.7 + 0.3 * shape) * bright).toFixed(2);
      }
      apply();
    },
  };
}

async function physics(canvas: HTMLCanvasElement, on: any, undo: Array<() => void>, later: (fn: () => void, ms: number) => number) {
  const mod: any = await import('matter-js');
  const M = mod.default ?? mod;
  const { Engine, Bodies, Composite, Mouse, MouseConstraint } = M;
  const ctx = canvas.getContext('2d')!;
  const engine = Engine.create();
  const dpr = Math.min(devicePixelRatio, 2);
  const family = getComputedStyle(document.querySelector('.v6 h2') ?? document.body).fontFamily;
  let w = 0, h = 0, walls: any[] = [], bodies: any[] = [], armed = false, started = false, armedAt = 0;
  const img = new Image(); img.src = '/brand/symbol_colour-on-dark.svg';
  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr;
    walls.forEach((b) => Composite.remove(engine.world, b));
    const t = 160;
    walls = [Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, { isStatic: true }), Bodies.rectangle(-t / 2, h / 2, t, h * 4, { isStatic: true }), Bodies.rectangle(w + t / 2, h / 2, t, h * 4, { isStatic: true })];
    Composite.add(engine.world, walls);
  }
  size(); on(window, 'resize', size);
  if (matchMedia('(pointer:fine)').matches) {
    const mouse = Mouse.create(canvas);
    mouse.pixelRatio = dpr; /* the canvas is drawn at dpr; keep pointer positions in CSS pixels */
    ['mousewheel', 'DOMMouseScroll', 'wheel'].forEach((ev) => canvas.removeEventListener(ev, mouse.mousewheel));
    Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.02, angularStiffness: 0.02, render: { visible: false } } }));
  }
  const LET: Array<[string, string]> = [['S', '#FFFFFF'], ['H', '#FFFFFF'], ['I', '#FFFFFF'], ['F', '#FFFFFF'], ['T', '#FFFFFF'], ['@', ''], ['U', '#C6FF1A'], ['P', '#C6FF1A']];
  function sequence() {
    const fs = Math.min(w / 5.2, h * 0.42);
    ctx.font = `800 ${fs}px ${family}`;
    const widths = LET.map(([c]) => c === '@' ? fs * 0.74 : ctx.measureText(c).width * 0.92);
    const gap = fs * 0.06, total = widths.reduce((a, b) => a + b, 0) + gap * (LET.length - 1);
    let x = (w - total) / 2;
    LET.forEach(([ch, col], i) => {
      const bw = widths[i], bh = fs * 0.74, cx = x + bw / 2; x += bw + gap;
      later(() => {
        if (ch === '@') { const r = bh / 2; const b = Bodies.circle(cx, -r * 2, r, { restitution: 0.55, frictionAir: 0.002, friction: 0.05 }); Object.assign(b, { ch: '@', r }); Composite.add(engine.world, b); bodies.push(b); return; }
        const b = Bodies.rectangle(cx, -bh, bw, bh, { restitution: 0.07, frictionAir: 0.0001, angle: (Math.random() - 0.5) * 0.24 });
        Object.assign(b, { ch, col, fs, bw, bh }); Composite.add(engine.world, b); bodies.push(b);
      }, i * 140);
    });
  }
  undo.push(() => { try { Composite.clear(engine.world, false); Engine.clear(engine); } catch {} });
  return {
    arm() { armed = true; armedAt = performance.now(); },
    tick() {
      if (!armed) return;
      const r = canvas.getBoundingClientRect();
      const play = r.top < innerHeight / 2 && r.bottom > 0;
      if (!play) return;
      if (!started && performance.now() - armedAt > 2000) { started = true; sequence(); }
      Engine.update(engine, 1000 / 60);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      bodies.forEach((b) => {
        ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
        if (b.ch === '@') { if (img.complete && img.naturalWidth) ctx.drawImage(img, -b.r, -b.r, b.r * 2, b.r * 2); }
        else { ctx.font = `800 ${b.fs}px ${family}`; ctx.fillStyle = b.col; ctx.fillText(b.ch, 0, b.bh * 0.04); }
        ctx.restore();
      });
    },
  };
}
