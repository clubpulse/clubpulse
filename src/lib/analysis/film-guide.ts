import { LOW_FPS_MESSAGE } from './pose-metrics';

/** Which card of the filming guide to open. */
export type GuideCardId = 'angle' | 'distance' | 'steady' | 'settings';

export const GUIDE_SEEN_KEY = 'shiftup.analyse.guide';

export type GuideCard = {
  id: GuideCardId;
  title: string;
  /** Short lines, in order. UK English. */
  lines: string[];
  /** Alt text for the drawing on this card. */
  alt: string;
};

export type FilmTipId = 'speed' | 'light' | 'view';
export type Platform = 'ios' | 'android' | 'other';
export type FilmTip = { id: FilmTipId; text: string; hints: string[] };

/** The phone the person is on, from the browser's user agent (the app's analyse tab is the same page in a web view). */
export function platformFromUserAgent(ua: string): Platform {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'other';
}

const IPHONE_HINT = 'iPhone: Slo-Mo, or Settings > Camera > Record Video > 60 fps.';
const ANDROID_HINTS = [
  'Samsung: tap the 30/60 badge in Video mode.',
  'Pixel: Video settings > Frame rate > 60 FPS.',
  'Others: Video settings > resolution/frame rate.',
];

/** The three pre-record points, per phone. Android gets 60 fps normal video, not slow-mo (some Android slow-mo files are saved already slowed). */
export function filmTips(platform: Platform): FilmTip[] {
  const speed: FilmTip = platform === 'android'
    ? { id: 'speed', text: 'Set Video to 60 fps. Normal speed, not slow-mo.', hints: ANDROID_HINTS }
    : platform === 'ios'
      ? { id: 'speed', text: 'Film in slow-mo (120 fps) or at least 60 fps.', hints: [IPHONE_HINT] }
      : { id: 'speed', text: 'Film in slow-mo (120 fps) or at least 60 fps.', hints: [IPHONE_HINT, 'Android: set Video to 60 fps, normal speed.'] };
  return [
    speed,
    { id: 'light', text: 'Film in good light.', hints: [] },
    { id: 'view', text: 'Pulls, hooks and cuts: film side-on. Drives: front-on.', hints: [] },
  ];
}

/** The generic set, used for the guide card's text */
export const FILM_TIPS: FilmTip[] = filmTips('other');

export const GUIDE_CARDS: GuideCard[] = [
  {
    id: 'angle',
    title: 'Angle',
    alt: 'A phone at chest height, level, filming a player from the side.',
    lines: [
      'Film side-on.',
      'Hold the phone at chest height.',
      'Keep the phone level.',
      'Use front-on only if that is the view you picked.',
    ],
  },
  {
    id: 'distance',
    title: 'Distance and framing',
    alt: 'A full body, head to feet, inside the camera frame.',
    lines: [
      'Keep the whole body in frame.',
      'Head to feet, for the whole action.',
      'Bowling: stand about 8–12 m back.',
      'Batting: stand about 4–6 m back.',
      'One batter is expected. Other people in the picture are ignored.',
      'Filming from far away? Use 4K at 60 fps and keep the whole player in frame.',
    ],
  },
  {
    id: 'steady',
    title: 'Steady phone',
    alt: 'A phone propped on a stand, still, with the light behind the camera.',
    lines: [
      'Use a tripod, or prop the phone up.',
      'Do not pan or zoom.',
      'Put the light behind the camera.',
      'One delivery or one shot in each clip.',
      'Bowling: the last few strides, the delivery, and the follow-through.',
      'Batting: the stance, the shot, and the finish.',
      'Use your own footage. Not TV or a broadcast.',
    ],
  },
  {
    id: 'settings',
    title: 'Phone settings',
    alt: 'Three icons: a speed gauge for frame rate, a sun for good light, and a phone for the camera view.',
    lines: FILM_TIPS.map((tip) => tip.text),
  },
];

export function guideCard(id: GuideCardId): GuideCard {
  return GUIDE_CARDS.find((card) => card.id === id) ?? GUIDE_CARDS[0];
}

export function guideIndex(id: GuideCardId): number {
  const index = GUIDE_CARDS.findIndex((card) => card.id === id);
  return index < 0 ? 0 : index;
}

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
