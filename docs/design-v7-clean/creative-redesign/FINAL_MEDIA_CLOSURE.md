# Final media closure (supplementary pack, 29 December 2026)

## What the supplementary pack contained
- `P14-empty-outdoor-nets.jpg` has the same SHA-256 as the earlier `P01` (same Pexels photograph). It adds no new photograph. Recorded here as AP14 (duplicate of P01) so it is not confused with the earlier hold-folder "P14 helmeted-cricketer-portrait".
- `V03-taunton-ground-aerial-4k-muted.mp4` (Pixabay, creator Radds, 3840x2160, 30 fps, 10.1 s, no audio) is the only newly usable asset. Status: conditional preview clearance. Identifiable ground; used only with a caption saying it is stock footage, not a ShiftUp club, and no partnership is implied.
- Rights-hold and excluded: AP15 (P15), AP16 (P16), V01, V02. None are in the repository, `public/` or any build.

## Derivatives (no originals, ZIPs or hold folders in the repo)
- `public/site/video/ground-aerial-1080.mp4` (2.27 MB) and `ground-aerial-720.mp4` (1.06 MB): H.264 high, no audio track, metadata stripped, faststart, 10.1 s, plays once and rests on the last frame. Script: `scripts/creative-review/build-video.sh` (verifies source SHA).
- Posters: `ground-aerial-poster-1920.webp` (177 KB), `-960.webp` (65 KB).
- Photographs: WebP at 480/768/1200/1920 with GPS and EXIF stripped (`scripts/creative-review/build-photos.mjs`).

## Video behaviour
Muted, `playsInline`, poster always in layout (no layout shift), video attached only near the viewport and only when motion is allowed (no `prefers-reduced-motion`, no data saver), 720p on narrow screens, plays only while at least a third visible and the tab is visible, plays once, visible Pause/Play/Replay control (44 px). Never autoplays over the homepage opening animation; it sits in its own band below the fold. Reduced motion and data saver show the poster only.

## Placeholder-slot reconciliation
| Slot | Outcome |
|---|---|
| home-hero | Replaced with P11 batter crop (`home-hero-match`); animated symbol overlay untouched |
| home-played-coaching | Replaced by `home-played-nets` (P01) |
| home-story-record | Product capture crop (technique mark and sessions), no photo |
| home-community-tea | Product capture crop of the Community feed (no placeholder wording), no photo |
| home-grassroots-nets | Removed; band is editorial typography |
| analysis-recording-nets | Removed; filming plan-view graphic moved beside the copy |
| academy-pathway-outfield | Removed |
| wellness-warm-up | Removed |
| players-hero-nets | Replaced by two cleanly cropped phone captures |
| players-coaching-nets | Typographic "1-to-1" plate (no photo) |
| coaches-hero-nets | Removed |
| about-club-saturday, our-story-clubhouse | Removed; credits caption updated |
No empty slates, "to be supplied" text or broken frames remain (checked on 11 routes at 1440 and 390).

## Honest limits
- No suitable cleared photograph exists for several grassroots scenes (club tea, scorebook coaching, club Saturday, clubhouse). Those requirements remain open internally; the public pages were redesigned around product capture and typography rather than filled with unsuitable imagery.
- Real people in the stock photographs are not ShiftUp members; no endorsement is implied.
- Not performed: Safari, Firefox, physical-device or screen-reader testing; authenticated `/dev-preview` role walkthrough on the protected preview; the Scout/Live body restyle; the 320 px chart-label responsive rework.
