# Media asset register (creative redesign)

Scope: every image, video, font, icon and 3D asset the redesigned public site uses. It builds on `../MEDIA_ASSET_REGISTER.md` (Phase 04) and `../rc2/MEDIA_PROVENANCE_REGISTER.md`. Nothing here was downloaded, bought or generated for photography. No AI-generated photographs are used as substitutes. Gaps are stated as gaps. Nothing in this register claims a licence that the repository does not evidence.

Status key: **Owned (by construction)** means produced by ShiftUp's own code or components; **Owner declaration required** means the repository cannot show authorship; **Unverified placeholder** means source, licence and consent are unknown, so the file must not go to production as photography; **Third party, licence on file** means a licence is recorded.

## 1. Product captures (new)

| File | Source | Creator | Licence | Commercial use | Attribution | Modification restrictions | Model release | Junior consent | Status |
|---|---|---|---|---|---|---|---|---|---|
| `public/site/product/*-desktop.webp`, `*-phone.webp` (see `public/site/product/manifest.json` for each file, screen, audience and state) | Screenshots of ShiftUp's own components rendered by the `/dev-preview` fixture route, captured by `scripts/creative-review/capture-product.mjs` | ShiftUp (code and render) | ShiftUp-owned; no third-party pixels except the fonts and the 3D replay figure listed below | Yes | None | None | Not applicable: no real person appears. Names and values are invented | Not applicable: no real junior. Junior fixtures are not captured; no junior Community functionality is shown as available | Owned (by construction). Must be labelled "Illustrative. Synthetic data." wherever shown |

Truthfulness: each manifest entry says what the capture shows. Values are invented fixtures, never observed player data, and the public pages must not call them results. The player Home one-fix card is deliberately not captured (see `KNOWN_ISSUES.md`).

## 2. Photography

| File | Used by | Source | Creator | Licence | Commercial | Attribution | Modification | Model release | Junior consent | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `public/site/photos/01.webp` | Players hero data | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/02.webp` | Analysis, coaches data | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/03.webp` | Academy | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/04.webp` | Wellness | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/05.webp` | Community (several people) | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/06.webp` | Homepage preserved animation, Analysis, Community | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/12.webp` | Safeguarding, Community, Parents | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/13.webp`, `14.webp`, `15.webp` | Academy, Parents session screens | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `photos/16.webp`, `18.webp` | Academy band, Analysis | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Unverified placeholder |
| `public/site/media/coaches-hero.jpg` | Coaches | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | **Appears to show a junior. Do not approve without a signed model release and guardian consent** | Unverified placeholder, blocked |
| `public/site/media/3d-front-on.jpg`, `how-to-film.png`, `net-clip-pose.png` | Analysis explainers | Unknown (stylised or rendered stills) | Unknown | Unverified | Unknown | Unknown | Unknown | Unknown | Unknown | Owner declaration required |

Policy for the redesign: new compositions do not depend on these files. Where a photograph is wanted, the page uses the `PhotoSlot` placeholder (designed Carbon frame, caption "Photograph to be supplied") and the shot is specified in `MISSING_ASSET_REQUIREMENTS.md`. Any existing `photos/*` use that survives (for example inside the preserved homepage animation) is flagged here as an unverified placeholder. The file set is stylised or synthetic by inspection, so treat it as AI-generated until the owner shows otherwise.

Candidates previously identified (Wikimedia Commons, CC BY-SA 4.0, Highgate ground photographs by the uploader "Acabashi") are not downloaded because the host is blocked from the workspace. They need a person to confirm the licence on the file page, and an owner decision on share-alike (see the requirements document).


### 2a. Real cricket photography (media pack, CR-I)

Supersedes the placeholders above for the slots it fills. See `PHOTOGRAPHY_INTEGRATION.md` for the clearance table, slot mapping and gaps. Files: `public/site/photo/*.webp` plus `manifest.json`. All Pexels Licence (free commercial use and editing, attribution not required, no implied endorsement), SHA-256 checked against the pack register, EXIF removed. Creators: aksinfo7 universe (P01), Imtiaz Ahmed (P03), Manoj Poosam (P04), Riccardo Parretti (P11). Status: Third party, licence on file; P11 pending owner venue and identifiability confirmation. No AI imagery.

## 3. Brand and icons

| File | Source | Creator | Licence | Commercial | Attribution | Modification | Model release | Junior consent | Status |
|---|---|---|---|---|---|---|---|---|---|
| `public/brand/logo-*.svg`, `symbol_*.svg`, `favicon.*`, `app-icon-1024.png`, `og-image-1200x630.png` | December 2026 brand kit applied in `f41afad3`, `41a15c97`, `6ad3a500` | Not recorded | Ownership rests on the owner's declaration (RC2 register, Q5 to Q8) | Presumed, not evidenced | None | None recorded | Not applicable | Not applicable | Owner declaration required |
| `public/site/art/hero-breakthrough.svg`, `public/site/v3/*.svg` (athlete, coach, parent, club, team, hero, error, offline and similar) | Vector artwork in the repository | Not recorded | Unrecorded | Unknown | Unknown | Unknown | Not applicable | Contains stylised figures; no real people | Owner declaration required. Not used by new public compositions except where a page keeps an existing error or offline illustration |
| Cricket geometry graphics (`Crease`, `PitchPlan`, `WagonWheel`, `Trajectory`, `StumpsMark`) in `src/components/public/` | Authored in code for the redesign | ShiftUp | ShiftUp-owned | Yes | None | None | Not applicable | Not applicable | Owned (by construction) |
| UI icons (lucide-react, per `package.json`) | npm package `lucide-react` | Lucide contributors | ISC | Yes | Licence notice retained in the package | None | Not applicable | Not applicable | Third party, licence on file (package) |

## 4. Fonts

| Font | Use | Source | Licence | Commercial | Notes |
|---|---|---|---|---|---|
| Barlow Condensed | Display headings and numerals (`--font-syne`) | Google Fonts via `next/font/google` (self-hosted at build) | SIL Open Font License 1.1 | Yes | Licence notice travels with the font files in the build |
| Inter | Body (`--font-inter`) | Google Fonts via `next/font/google` | SIL Open Font License 1.1 | Yes | As above |

No other web fonts are introduced by the redesign.

## 5. 3D and motion assets

| Asset | Used by | Source | Licence | Notes | Status |
|---|---|---|---|---|---|
| `public/net-lab/models/batter_grab3d_man_base_web.glb` | 3D replay figure (visible only inside captured product screens) | Grab3D "Man Base Character" | CC0 1.0. AI-assisted per the source licence file; disclosed in `THIRD_PARTY_NOTICES.md` | Modified by ShiftUp (decimated, recoloured, posed in code). Acceptability of AI-assisted origin is an owner decision already tracked | Third party, licence on file |
| `public/net-lab/stills/{crease,drs,ground,setter,setter-top}.jpg` | Net Lab scene stills | Unrecorded; consistent with renders of ShiftUp's procedural scene | Unrecorded | Not photography | Owner declaration required |
| Procedural turf, pitch and sky textures | 3D replay | Generated in code | ShiftUp-owned | No third-party pixels | Owned (by construction) |
| Scroll, reveal and diagram motion | All redesigned pages | GSAP (existing dependency) with ShiftUp code | GSAP standard licence as already used by the site | No video assets are used | Existing dependency; licence position unchanged |
| Video | None | Not used | Not applicable | No video file is shipped. Pages must not present a moving image as a real session recording | Not applicable |

## 6. Open items for the owner

1. Declare authorship and ownership for the brand kit, the Net Lab stills and the vector artwork (templates in the RC2 register).
2. Decide whether `public/site/photos/*` and `public/site/media/*` stay as internal placeholders or are removed from the build once cleared photography exists.
3. Never approve `coaches-hero.jpg` without a model release and guardian consent.
4. Supply cleared photography against `MISSING_ASSET_REQUIREMENTS.md`.
