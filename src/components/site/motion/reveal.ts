import type { gsap as GSAP } from 'gsap';
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger';
import type SplitType from 'split-type';

export type Libs = { g: typeof GSAP; ST: typeof ScrollTriggerType; Split: typeof SplitType };

export type Reveals = {
  /** Split the hero headline and hide its letters. Call once the libraries are loaded. */
  hideHero: () => void;
  /** Play the hero headline. */
  playHero: (delay?: number) => void;
  destroy: () => void;
};

const HEADING = '.su-main h2.su-h2';
const LEDE = '.su-main .su-lede';
const SKIP = '.su-hero, [data-no-motion]';
const HERO_H1 = '.su-hero .su-h1';
const PILLAR_IMG = '#pillars a.su-card > img';

/**
 * Split-text and scroll choreography for the marketing pages. Nothing is hidden until the moment it animates, so a page
 * that fails to load these libraries stays fully readable.
 *
 * - The hero headline rises in letter by letter.
 * - Section headings do the same as they scroll into view; plain lead paragraphs rise and fade in.
 * - Home page pillar photos drift with the scroll and ease up on hover (desktop pointers only).
 *
 * Headings are split into letters only while they animate, then put back exactly as they were, so copy, find-in-page
 * and screen readers always get the real text (an aria-label carries it during the animation).
 */
export function createReveals(libs: Libs, root: HTMLElement, opts: { hover: boolean }): Reveals {
  const { g, ST, Split } = libs;
  const ctx = g.context(() => {}, root);
  const cleanups: Array<() => void> = [];
  const seen = new WeakSet<Element>();

  function splitHeading(el: HTMLElement) {
    const label = el.textContent?.trim() ?? '';
    el.style.animation = 'none'; // the hero's CSS entrance would otherwise fight the letters
    const split = new Split(el, { types: 'words,chars', tagName: 'span' });
    const chars = split.chars ?? [];
    (split.words ?? []).forEach((w) => { w.style.display = 'inline-block'; w.style.whiteSpace = 'nowrap'; });
    chars.forEach((c) => { c.style.display = 'inline-block'; });
    if (label) el.setAttribute('aria-label', label);
    g.set(chars, { yPercent: 55, opacity: 0, rotate: 4, transformOrigin: '0% 100%' });
    let reverted = false;
    const revert = () => {
      if (reverted) return;
      reverted = true;
      split.revert();
      el.removeAttribute('aria-label');
    };
    cleanups.push(revert);
    return {
      play(delay = 0) {
        ctx.add(() => {
          g.to(chars, {
            yPercent: 0, opacity: 1, rotate: 0, duration: 0.7, ease: 'back.out(1.6)', delay,
            stagger: Math.min(0.035, 0.8 / Math.max(chars.length, 1)),
            onComplete: revert,
          });
        });
      },
      revert,
    };
  }

  // Hero
  let hero: ReturnType<typeof splitHeading> | null = null;
  const hideHero = () => {
    const h1 = root.querySelector<HTMLElement>(HERO_H1);
    if (!h1 || seen.has(h1)) return;
    seen.add(h1);
    hero = splitHeading(h1);
  };
  const playHero = (delay = 0) => { hero?.play(delay); };

  // Section headings and lead paragraphs, revealed as they come into view. Anything already on screen at load stays as it is.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      if (el.matches(HEADING)) splitHeading(el).play(0);
      else ctx.add(() => { g.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', clearProps: 'opacity,transform' }); });
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  const scan = () => {
    const nodes = root.querySelectorAll<HTMLElement>(`${HEADING}, ${LEDE}`);
    nodes.forEach((el) => {
      if (seen.has(el) || el.closest(SKIP)) return;
      if (el.matches(LEDE) && el.children.length > 0) return; // links or emphasis inside: leave it alone
      seen.add(el);
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already on screen
      io.observe(el);
    });
  };
  scan();
  const rescan = window.setTimeout(scan, 700); // sections that render a moment after load

  // Home page pillar photos: slow drift with scroll, and a gentle push-in on hover.
  root.querySelectorAll<HTMLImageElement>(PILLAR_IMG).forEach((img) => {
    const card = img.parentElement;
    if (!card) return;
    ctx.add(() => {
      g.set(img, { scale: 1.1, transformOrigin: '50% 50%' });
      g.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });
    if (opts.hover) {
      const on = () => g.to(img, { scale: 1.16, duration: 0.9, ease: 'expo.out', overwrite: 'auto' });
      const off = () => g.to(img, { scale: 1.1, duration: 0.9, ease: 'expo.out', overwrite: 'auto' });
      card.addEventListener('mouseenter', on);
      card.addEventListener('mouseleave', off);
      card.addEventListener('focusin', on);
      card.addEventListener('focusout', off);
      cleanups.push(() => {
        card.removeEventListener('mouseenter', on);
        card.removeEventListener('mouseleave', off);
        card.removeEventListener('focusin', on);
        card.removeEventListener('focusout', off);
      });
    }
  });

  // Photos and fonts change the page height: let the scroll triggers measure again once they have settled.
  const refresh = () => ST.refresh();
  window.addEventListener('load', refresh);
  void document.fonts?.ready.then(refresh);
  cleanups.push(() => window.removeEventListener('load', refresh));

  return {
    hideHero,
    playHero,
    destroy() {
      window.clearTimeout(rescan);
      io.disconnect();
      cleanups.forEach((fn) => fn());
      ctx.revert();
    },
  };
}
