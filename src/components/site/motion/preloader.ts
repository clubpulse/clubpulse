import { PRELOADER_HARD_CAP_MS, PRELOADER_TOTAL_MS } from './gates';

/** `done` resolves true when the preloader played out or was skipped, false when it was cancelled (page left or remounted). */
export type Preloader = { done: Promise<boolean>; cancel: () => void };

const WORD = 'SHIFTUP';

/**
 * The opening beat of the site: the name rises in, swaps to "Greatness" in lime, then zooms away.
 * About five seconds in total, slow enough to read, once per browser session (the caller decides). Click or any key skips it.
 *
 * Pure DOM and CSS (see .su-loader in site.css), so it does not wait for the animation libraries to load,
 * and it removes itself even if nothing else on the page works (a CSS timer hides it by PRELOADER_HARD_CAP_MS).
 * `onReveal` is called as the overlay starts to fade so the hero headline can begin underneath it.
 */
export function runPreloader(onReveal: () => void): Preloader {
  const el = document.createElement('div');
  el.className = 'su-loader';
  el.setAttribute('aria-hidden', 'true');

  const w1 = document.createElement('div');
  w1.className = 'su-loader-word';
  [...WORD].forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.style.setProperty('--i', String(i));
    w1.appendChild(s);
  });
  const w2 = document.createElement('div');
  w2.className = 'su-loader-word lime';
  w2.textContent = 'Greatness';
  el.append(w1, w2);

  let finished = false;
  let revealed = false;
  let resolveDone: (completed: boolean) => void = () => {};
  const done = new Promise<boolean>((r) => { resolveDone = r; });
  const timers: number[] = [];

  const reveal = () => {
    if (revealed) return;
    revealed = true;
    onReveal();
  };
  const finish = (completed = true) => {
    if (finished) return;
    finished = true;
    timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener('keydown', skip);
    el.remove();
    reveal();
    resolveDone(completed);
  };
  function skip() {
    if (finished) return;
    el.classList.add('skip');
    reveal();
    timers.push(window.setTimeout(() => finish(true), 170));
  }

  el.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', skip);
  timers.push(window.setTimeout(reveal, Math.round(PRELOADER_TOTAL_MS * 0.75)));
  timers.push(window.setTimeout(() => finish(true), PRELOADER_TOTAL_MS + 50));
  timers.push(window.setTimeout(() => finish(true), PRELOADER_HARD_CAP_MS));
  document.body.appendChild(el);

  return { done, cancel: () => finish(false) };
}
