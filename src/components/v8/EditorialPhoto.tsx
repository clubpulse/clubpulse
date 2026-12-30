// Cleared stock photography for signed-in editorial headers. These are not club, member or
// player pictures. Rights-hold and pending-clearance slots are not used here.

const SLOTS = {
  nets: {
    src: '/site/photo/home-played-nets-1200.webp',
    srcSet: '/site/photo/home-played-nets-480.webp 480w, /site/photo/home-played-nets-768.webp 768w, /site/photo/home-played-nets-1200.webp 1200w, /site/photo/home-played-nets-1920.webp 1920w',
    alt: 'An empty covered cricket net with stumps set at each end, on green artificial turf',
    caption: 'A practice net with stumps set. Stock photograph, not a ShiftUp club.',
  },
  academy: {
    src: '/site/photo/academy-drill-nets-1200.webp',
    srcSet: '/site/photo/academy-drill-nets-480.webp 480w, /site/photo/academy-drill-nets-768.webp 768w, /site/photo/academy-drill-nets-1200.webp 1200w, /site/photo/academy-drill-nets-1920.webp 1920w',
    alt: 'A covered cricket practice net with a bat lying on green artificial turf and stumps at each end',
    caption: 'A practice net. Stock photograph, not a ShiftUp club.',
  },
  ball: {
    src: '/site/photo/home-played-scorebook-1200.webp',
    srcSet: '/site/photo/home-played-scorebook-480.webp 480w, /site/photo/home-played-scorebook-768.webp 768w, /site/photo/home-played-scorebook-1200.webp 1200w, /site/photo/home-played-scorebook-1920.webp 1920w',
    alt: 'A red cricket ball resting on dry ground beside the base of the stumps',
    caption: 'Ball and stumps. Stock photograph.',
  },
  helmet: {
    src: '/site/photo/parents-hero-club-nets-1200.webp',
    srcSet: '/site/photo/parents-hero-club-nets-480.webp 480w, /site/photo/parents-hero-club-nets-768.webp 768w, /site/photo/parents-hero-club-nets-1200.webp 1200w',
    alt: 'A navy blue cricket helmet with a steel face guard resting on a wall, with green foliage behind',
    caption: 'A batter helmet. Stock photograph, not a ShiftUp member.',
  },
} as const;

export type EditorialSlot = keyof typeof SLOTS;

export function EditorialPhoto({ slot, kicker }: { slot: EditorialSlot; kicker: string }) {
  const photo = SLOTS[slot];
  return (
    <figure className="v8-edito">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} srcSet={photo.srcSet} sizes="(max-width: 767px) 100vw, 1120px" alt={photo.alt} />
      <figcaption>
        <span className="v8-eyebrow">{kicker}</span>
        <span>{photo.caption}</span>
      </figcaption>
    </figure>
  );
}
