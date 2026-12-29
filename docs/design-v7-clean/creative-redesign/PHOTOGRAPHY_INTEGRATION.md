# Photography integration (CR-I)

Source: `ShiftUp_Real_Cricket_Media_Pack.zip` (supplied by the owner, 29 December 2026). Genuine photographs only. No AI-generated or AI-extended imagery. The ZIP, the `hold` folder, P06 and all originals stay outside the repository; only optimised, EXIF-free derivatives are committed.

## Pipeline

`scripts/creative-review/build-photos.mjs` reads the private originals, verifies each SHA-256 against the pack's register CSV, crops per slot, and writes responsive WebP (480, 768, 1200 and, for wide slots, 1920 px) to `public/site/photo/`, plus `manifest.json` (full record) and `src/components/public/photo-manifest.json` (compact lookup). `PhotoSlot` resolves a slot by `id`, renders `<img srcSet sizes width height alt>` with lazy loading, and falls back to the labelled slate when a slot has no cleared file. EXIF and XMP were checked absent in every output (PIL).

## Clearance record

| Asset | Creator | Source | Licence | SHA-256 | Decision |
|---|---|---|---|---|---|
| P01 | aksinfo7 universe | pexels.com/photo/outdoor-cricket-net-practice-area-with-bright-stumps-36676877 | Pexels | verified | Used. No people, no marks |
| P03 | Imtiaz Ahmed | pexels.com/photo/cricket-20652472 | Pexels | verified | Used (scorebook, square crop) |
| P04 | Manoj Poosam | pexels.com/photo/close-up-of-a-blue-cricket-helmet-outdoors-30401164 | Pexels | verified | Used. Close-up equipment, no face |
| P11 | Riccardo Parretti | pexels.com/photo/a-person-in-white-uniform-playing-cricket-on-green-grass-field-10469894 | Pexels | verified | Used on the protected preview only, wide display, pending owner venue and identifiability confirmation |
| P05 | K PRASAD | Pexels | Pexels | verified | Not used. Legible brand mark on a stump base and a visible distant crowd |
| P02 | Imtiaz Ahmed | Pexels | Pexels | verified | Not used. Bat logo visible |
| P06 | Pending | n/a | n/a | n/a | Not used. School-age players and an identifiable venue; owner check pending |
| P07 to P10, P13, P14 | Pack `hold` set | n/a | n/a | n/a | Not used (held by the pack's own register) |
| P12 | Pack | n/a | n/a | n/a | Not used (excluded by the pack) |
| Videos, Unsplash links | Pack | n/a | n/a | n/a | Not used (not downloadable here, and clearance not recorded) |

Pexels licence: free commercial use and editing, attribution not required, and the subjects or brands must not be implied to endorse ShiftUp. The pages say the photographs are not ShiftUp clubs or members. The About page carries a credits line.

## Slot to photo

| Slot id | Page | Photo | Ratio | Largest file |
|---|---|---|---|---|
| `home-hero-nets` | Home hero | P01 | 4/5 | 295 KB at 1200 |
| `home-played-green` | Home, played band | P11 | 3/2 | 206 KB at 1920 |
| `home-played-scorebook` | Home, played band | P03 | 1/1 | 86 KB at 1920 |
| `academy-drill-nets` | Academy pillar | P01 | 16/10 | 379 KB at 1920 |
| `parents-hero-club-nets` | Parents | P04 | 4/5 | 111 KB at 1200 |
| `safeguarding-nets` | Safeguarding | P04 | 3/2 | 145 KB at 1920 |
| `community-hero` | Community pillar | P11 | 4/3 | 228 KB at 1920 |

Total committed photography: about 2.9 MB across 27 files. Mobile browsers pick the 480 or 768 px variants (verified in a real browser: naturalWidth above zero, no horizontal overflow at 1440 and 390 on all five pages that carry photographs).

Reuse: Parents and Safeguarding share P04 in different crops; Home and Community share P11. This is a consequence of a small pack, not a design choice.

## Gaps (still labelled slates)

The pack has no people photography of coaching, filming, warm-ups, parents, women's or mixed club cricket, or clubhouse life. These slots remain placeholders until cleared photographs exist (briefs are in `MISSING_ASSET_REQUIREMENTS.md`): `home-played-coaching`, `home-community-tea`, `home-grassroots-nets`, `players-coaching-nets`, `players-hero-nets`, `coaches-hero-nets`, `academy-pathway-outfield`, `wellness-warm-up`, `analysis-recording-nets`, `about-club-saturday`, `our-story-clubhouse`.

## Owner actions

1. Confirm the venue and identifiability position for P11 (or replace it).
2. Complete the P06 check if you want it considered.
3. Decide whether to keep the About credits line (not required by the licence).
4. Commission or supply the people photography above.

## Animation

Photographs sit beside the protected opening animation. The loader, symbol, timings and skip are unchanged. Replay was exercised on first arrival, refresh, away and back, history back, forward and logo click with the hero photograph loading each time.

Note on a dev-only observation: in `next dev`, React Strict Mode mounts the effect twice, which discards a Skip pressed before the engine starts, so the intro plays. In the production build the same immediate-Skip test removes the loader at once and scrolling works. This is retested on the final production build in the delivery report.
