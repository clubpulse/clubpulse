# SHIFTUP V7 Media Requirements Manifest (Phase 04B)

Status of every slot: **open**. Current files are development-only placeholders of unverified provenance (see `MEDIA_ASSET_REGISTER.md`). Nothing here is approved for production.

Permissions column: "adult release" means a signed model release for each identifiable adult; "junior" means no identifiable under-18 without parental written consent, and the safe default is no identifiable juniors at all; "ground" means club or ground permission for a visible name.

| Page and section | Subject | Camera angle | Orientation and ratio | Minimum resolution | Intended crop | Photo or footage | Current placeholder | Permissions |
|---|---|---|---|---|---|---|---|---|
| Players, hero | Adult club cricketer at nets, between deliveries, daylight | Eye level, 3/4 front, shallow depth of field | Landscape 16:9 (mobile crop 4:5) | 2400 x 1350 | Subject right of centre, left third clear for headline | Photo; optional 6 to 8 s loop | `photos/01.webp` | Adult release, ground |
| Analysis, hero | Batter or bowler in nets, full body visible | Side-on and front-on pair | Landscape 16:10 | 2560 x 1600 | Full figure, space at left for copy | Footage preferred (2 to 4 s clips) plus a still | `photos/02.webp`, `media/3d-front-on.jpg` (render) | Adult release, ground |
| Analysis, sticky stage | Three phases of one stroke (set-up, contact, follow-through) | Fixed tripod, side-on | Landscape 16:10 | 1920 x 1200 each | Consistent framing across three frames | Stills from one clip | `media/how-to-film.png` (illustration) | Adult release |
| Academy, hero | Coaching session with adult coach and adult players | Waist height, behind coach | Landscape 16:9 | 2400 x 1350 | Coach left, group right | Photo | `photos/03.webp` | Adult release, ground |
| Academy, band | Notebook, cones, practice plan on a bench | Top-down | Landscape 21:9 | 2400 x 1030 | Centre crop | Photo | `photos/16.webp` | Property only |
| Wellness, hero | Warm-up or recovery stretch, adult, no face required | Low angle, side | Landscape 16:9 | 2400 x 1350 | Subject lower third | Photo | `photos/04.webp` | Adult release if face shown |
| Community, hero | Grassroots club ground at dusk or tea interval, adults only | Wide, from boundary | Landscape 16:9 | 2400 x 1350 | Horizon on upper third | Photo | `photos/05.webp` | Adult release, ground |
| Community, club detail | Scorebook, kit bag, club noticeboard | Close, 45 degrees | Square 1:1 | 1600 x 1600 | Centre | Photo | `photos/06.webp` | Property, ground |
| Coaches, hero | Adult coach with adult player at nets | Eye level, over shoulder | Landscape 16:9 | 2400 x 1350 | Coach centre-left | Photo | `media/coaches-hero.jpg` (shows a young player: do not approve without a release) | Adult release, junior if applicable |
| Parents, hero and session plan | Parent watching nets from the boundary, no identifiable child | Behind the parent | Landscape 16:9, portrait 4:5 | 2400 x 1350 | Parent right, field left | Photo | `photos/12.webp` to `15.webp` | Adult release; no identifiable juniors |
| Safeguarding, hero | Parent and young player at club nets, shown from behind or hands only | Behind, shoulder height | Portrait 4:5 | 1600 x 2000 | Figure centre, lower third clear | Photo | `photos/12.webp` | Parental written consent if any child is identifiable; default: hands and kit only |
| Pricing, Scores, FAQ, Contact | No photography required | n/a | n/a | n/a | n/a | n/a | none | n/a |
| About and Our story | Honest club scene, real Saturday (tea, kit, scorebook), no staged team shots | Documentary, natural light | Landscape 3:2 | 2400 x 1600 | Free | Photo | none (typographic) | Adult release, ground |
| Homepage | Unchanged in Phase 04B; animation-dependent `photos/06.webp` must not be swapped without a separate approved brief | n/a | n/a | n/a | n/a | n/a | `photos/06.webp` | Unverified |

Sourcing order once access exists: ShiftUp-owned shoot, CC0 or public domain, Unsplash, Pexels, Pixabay, CC BY with verified permissions. CC BY-SA candidates in the register need individual owner approval. No AI-generated photography and no paid assets.

## Phase 05 additions

- Player Home Today lead panel: a real, licensed or player-owned cricket frame at 16:9 (mobile) and roughly 5:6 (desktop) would improve the footage-first layout in the preview. Until supplied, the existing icon tile fallback remains. Requirement only; nothing was sourced or bought.

## Phase 06 additions (analysis workspace and visualisation)

Requirements only. Nothing was sourced, bought or generated. Every item needs a verifiable commercial-use licence on file before it is added to the register; no AI-generated photographic assets; no unlicensed broadcast footage; no identifiable juniors without written parental consent.

| Where | Need | Format | Notes |
| --- | --- | --- | --- |
| 3D replay, sky | Licensed outdoor HDRI or sky panorama (overcast and clear) | 2k to 4k equirectangular, compressed | Replaces the procedural sky gradient; must be usable commercially and redistributable inside a web app |
| 3D replay, ground | Photographic outfield grass and worn clay pitch textures (tileable, albedo and roughness) | 1k to 2k, compressed (KTX2 or WebP) | Replaces procedural stripes and clay; keep under a mobile texture budget |
| 3D replay, figure | Rigged human model compatible with the existing joint set, plus bat, pads, gloves, helmet | glTF or GLB, under 2 MB, with licence text | Must map to the existing pose joints without altering tracked positions; not motion capture |
| 3D replay, ground | Stumps, bails, boundary rope, sight screen | glTF or GLB | Current primitives are acceptable until replaced |
| Analysis entry and guides | Licensed filming-guidance stills or short clips (tripod position, side-on and front-on) | Photo or 2 to 4 s clips | Adults only unless written parental consent |
| Ball tracking, Net Lab | Real net-practice footage for documentation screens | Short clips with release | Preview currently uses clearly labelled synthetic fixtures |
| Public Analysis demo | Same footage as above, for a separately approved homepage brief | n/a | No homepage change proposed or made in Phase 06 |

## Phase 06B and 07 additions

- Written confirmation of SMPL and SMPL-X commercial terms and the GVHMR licence version (see register section G).
- Owner decision on whether the AI-assisted CC0 Grab3D model may be used in the replay viewer.
- A licensed, rigged human mesh and kit set (or the confirmed SMPL mesh) mapped to the existing 33-point pose, with a documented retargeting spec, before the replay viewer figure can move beyond primitives.
- Authentic, cleared cricket photography and footage for Academy instructional media and Community editorial imagery, adults only unless written parental consent.
