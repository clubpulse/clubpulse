import { LOW_FPS_MESSAGE } from './pose-metrics';

/** What the sheet can point at when a result needs it: a camera view card or one of the four rows. */
export type GuideCardId = 'angle' | 'distance' | 'steady' | 'settings' | 'clip';

export const GUIDE_SEEN_KEY = 'shiftup.analyse.guide';

export type FilmTipId = 'speed' | 'light' | 'view';
export type Platform = 'ios' | 'android' | 'other';
export type FilmTip = { id: FilmTipId; text: string; hints: string[]; /** Small Lime label above the text */ label?: string };

/** The phone the person is on, from the browser's user agent (the app's analyse tab is the same page in a web view). */
export function platformFromUserAgent(ua: string): Platform {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'other';
}

export const RECOMMENDED_LEAD = '4K at 60 fps, keep the whole player in frame.';
const DEVICE_HINTS = [
  'iPhone: Settings > Camera > Record Video > 4K at 60 fps.',
  'Android: Camera > Video > 4K at 60 fps.',
];

/** The pre-record points. One recommendation for every phone: 4K at 60 fps, normal speed, with the same two device hints. */
export function filmTips(_platform: Platform = 'other'): FilmTip[] {
  return [
    { id: 'speed', label: 'Recommended settings', text: RECOMMENDED_LEAD, hints: DEVICE_HINTS },
    { id: 'light', text: 'Film in good light.', hints: [] },
    { id: 'view', text: 'Pulls, hooks and cuts: film side-on. Drives: front-on.', hints: [] },
  ];
}

/** The generic set, used for the guide card's text */
export const FILM_TIPS: FilmTip[] = filmTips('other');

/** The two camera positions, shown as real photos. Plain text under each; no drawings. */
export type GuideView = { id: 'side' | 'front'; title: string; line: string; src: string; alt: string };
export const GUIDE_VIEWS: GuideView[] = [
  { id: 'side', title: 'Side-on', line: 'Square of the wicket, chest height, phone level', src: '/site/media/how-to-film.png', alt: 'A bowler seen from the side, with a phone on a tripod square of the wicket.' },
  { id: 'front', title: 'Front-on', line: 'Straight down the pitch, full body in frame', src: '/site/media/3d-front-on.jpg', alt: 'A bowler seen from the camera at the bowler\'s end, facing the lens.' },
];

/** The four things to get right, one scannable row each. The icon names are Lucide icons. */
export type GuideRow = { id: Exclude<GuideCardId, 'angle'>; icon: 'person' | 'phone' | 'gauge' | 'video'; title: string; line: string };
export const GUIDE_ROWS: GuideRow[] = [
  { id: 'distance', icon: 'person', title: 'Whole body in frame', line: 'Head to feet · 4–6 m batting, 8–12 m bowling' },
  { id: 'steady', icon: 'phone', title: 'Keep the phone steady', line: 'Use a tripod or prop it up · no pan or zoom · light behind camera' },
  { id: 'settings', icon: 'gauge', title: '60 fps or Slo-Mo', line: '120 fps Slo-Mo or 60 fps (4K 60 fps if filming from far away)' },
  { id: 'clip', icon: 'video', title: 'One ball per clip', line: 'Full action from stance or run-up to finish · own footage only (no TV clips)' },
];

/**
 * Which card explains this result. Null when nothing in the warnings points at the guide.
 * Feet and a crowded picture both sit on the distance card. A slow or moving camera sits on
 * the steady-phone card. A view that does not match sits on the angle card.
 */
export function guideCardFor(warnings: string[]): GuideCardId | null {
  const text = warnings.join('\n').toLowerCase();
  if (text.includes('feet out of frame')) return 'distance';
  if (text.includes('more than one person')) return 'distance';
  if (text.includes(LOW_FPS_MESSAGE.toLowerCase()) || text.includes('pan') || text.includes('zoom') || text.includes('phone moved')) return 'steady';
  if (text.includes('looks front-on') || text.includes('looks side-on')) return 'angle';
  return null;
}

/** What Tab should do at the edge of the dialog. Esc always closes. */
export function guideKey(key: string, shiftKey: boolean, atFirst: boolean, atLast: boolean): 'close' | 'focus-first' | 'focus-last' | null {
  if (key === 'Escape') return 'close';
  if (key !== 'Tab') return null;
  if (shiftKey && atFirst) return 'focus-last';
  if (!shiftKey && atLast) return 'focus-first';
  return null;
}
