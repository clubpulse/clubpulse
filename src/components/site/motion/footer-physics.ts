import type { gsap as GSAP } from 'gsap';

type Gsap = typeof GSAP;

export type FooterPhysics = { destroy: () => void };

const LETTERS: Array<[string, string]> = [['S', '#FFFFFF'], ['H', '#FFFFFF'], ['I', '#FFFFFF'], ['F', '#FFFFFF'], ['T', '#FFFFFF'], ['@', ''], ['U', '#C6FF1A'], ['P', '#C6FF1A']];
const SYMBOL = '/brand/symbol_colour-on-dark.svg';

type Body = import('matter-js').Body & { ch?: string; col?: string; fs?: number; bw?: number; bh?: number; r?: number };

/**
 * The footer's playful end note: the letters of SHIFTUP drop into a canvas below the footer links and can be thrown about with the mouse.
 * The SHIFT-UP gap is the real SHIFTUP symbol, drawn as-is from the brand file.
 *
 * The caller only creates this on desktop with a mouse and motion allowed. It sits below the links, never over them, runs only while
 * on screen, and is decorative (the canvas is aria-hidden).
 */
export async function createFooterPhysics(canvas: HTMLCanvasElement, g: Gsap): Promise<FooterPhysics | null> {
  const mod = await import('matter-js');
  const M = ((mod as { default?: typeof import('matter-js') }).default ?? mod) as typeof import('matter-js');
  const { Engine, Bodies, Composite, Mouse, MouseConstraint } = M;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  canvas.dataset.active = 'true';
  const family = getComputedStyle(document.querySelector('.su-site h2') ?? document.body).fontFamily;
  await document.fonts?.ready;

  const engine = Engine.create();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const img = new Image();
  img.src = SYMBOL;
  let w = 0;
  let h = 0;
  let walls: import('matter-js').Body[] = [];
  const bodies: Body[] = [];
  const timers: number[] = [];
  let started = false;
  let visible = false;
  let ready = false;
  let destroyed = false;

  const size = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    walls.forEach((b) => Composite.remove(engine.world, b));
    const t = 160;
    walls = [
      Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, { isStatic: true }),
      Bodies.rectangle(-t / 2, h / 2, t, h * 4, { isStatic: true }),
      Bodies.rectangle(w + t / 2, h / 2, t, h * 4, { isStatic: true }),
    ];
    Composite.add(engine.world, walls);
  };
  size();
  window.addEventListener('resize', size);

  const mouse = Mouse.create(canvas);
  (mouse as unknown as { pixelRatio: number }).pixelRatio = dpr; // the canvas is drawn at dpr; keep pointer positions in CSS pixels
  const wheel = (mouse as unknown as { mousewheel: EventListener }).mousewheel;
  ['mousewheel', 'DOMMouseScroll', 'wheel'].forEach((ev) => canvas.removeEventListener(ev, wheel)); // let the page keep scrolling over the canvas
  const drag = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.02, render: { visible: false } } });
  Composite.add(engine.world, drag);

  const drop = () => {
    const fs = Math.min(w / 5.2, h * 0.42);
    ctx.font = `800 ${fs}px ${family}`;
    const widths = LETTERS.map(([c]) => (c === '@' ? fs * 0.74 : ctx.measureText(c).width * 0.92));
    const gap = fs * 0.06;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (LETTERS.length - 1);
    let x = (w - total) / 2;
    LETTERS.forEach(([ch, col], i) => {
      const bw = widths[i];
      const bh = fs * 0.74;
      const cx = x + bw / 2;
      x += bw + gap;
      timers.push(window.setTimeout(() => {
        if (destroyed) return;
        const b: Body = ch === '@'
          ? Object.assign(Bodies.circle(cx, -bh, bh / 2, { restitution: 0.55, frictionAir: 0.002, friction: 0.05 }), { ch, r: bh / 2 })
          : Object.assign(Bodies.rectangle(cx, -bh, bw, bh, { restitution: 0.07, frictionAir: 0.0001, angle: (Math.random() - 0.5) * 0.24 }), { ch, col, fs, bw, bh });
        Composite.add(engine.world, b);
        bodies.push(b);
      }, i * 140));
    });
  };

  const tick = () => {
    if (!visible || !ready) return;
    if (!started) { started = true; drop(); }
    Engine.update(engine, 1000 / 60);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of bodies) {
      ctx.save();
      ctx.translate(b.position.x, b.position.y);
      ctx.rotate(b.angle);
      if (b.ch === '@') {
        if (img.complete && img.naturalWidth && b.r) ctx.drawImage(img, -b.r, -b.r, b.r * 2, b.r * 2);
      } else if (b.ch && b.fs) {
        ctx.font = `800 ${b.fs}px ${family}`;
        ctx.fillStyle = b.col ?? '#fff';
        ctx.fillText(b.ch, 0, (b.bh ?? 0) * 0.04);
      }
      ctx.restore();
    }
  };

  // Simulate only while the canvas is on screen, and wait a beat after it arrives before dropping the letters.
  let armTimer = 0;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !ready) armTimer = window.setTimeout(() => { ready = true; }, 600);
  }, { threshold: 0.35 });
  io.observe(canvas);
  g.ticker.add(tick);

  return {
    destroy() {
      destroyed = true;
      g.ticker.remove(tick);
      io.disconnect();
      window.clearTimeout(armTimer);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', size);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      canvas.dataset.active = 'false';
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
