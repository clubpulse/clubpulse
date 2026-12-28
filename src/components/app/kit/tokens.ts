// Typed values for the authenticated application component kit. The same values live in kit.css as --k-* variables;
// this file is for code that needs them (tests, charts). Brand values are the existing ones, none are new.

export const KIT = {
  colour: {
    navy: '#0A1024',
    navySurface: '#121A36',
    lime: '#C6FF1A',
    carbon: '#101211',
    ivory: '#F5F4EF',
    graphite: '#252925',
  },
  pillar: { analysis: '#FBBF24', community: '#60A5FA', wellness: '#F472B6', academy: '#2DD4BF' },
  /** Four-pixel spacing foundation */
  space: [0, 4, 8, 12, 16, 20, 24, 32, 40, 48] as const,
  radius: { control: 8, panel: 12, media: 16 },
  /** Smallest size of a primary touch target, in pixels */
  touch: 44,
} as const;

export type Tone = 'neutral' | 'positive' | 'attention' | 'danger';
export type PillarKey = keyof typeof KIT.pillar;
