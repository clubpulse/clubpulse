# SHIFTUP V7 Media Asset Register

Maintained on `design/shiftup-v7-clean`. Updated in Phase 04 and Phase 04B (28 December 2026).

## Summary of position

**No asset in this register is approved for production.**

The Phase 04 workspace cannot download from Unsplash, Pexels, Pixabay, Wikimedia Commons or Openverse. Every request to those hosts was refused by the network allowlist (HTTP 403 from the agent proxy), and I did not try to get round that. Web search results could be read, so candidate assets were identified and their licence wording noted from search snippets only. Nothing has been downloaded, so there are no new files in the repository and no download dates to record.

A licence must be confirmed on each asset's own page, and the file downloaded by a person with access, before any candidate below moves from "Candidate" to "Approved".

## A. Existing repository assets (unverified provenance, temporary placeholders)

The repository holds no licence, source, photographer or model-release record for any of these files. They have no EXIF data. By visual inspection the `photos/` set looks stylised or synthetic (night scenes, uniform grading, no identifiable venue), so they should be treated as AI-generated until the owner shows otherwise. Under the Phase 04 policy they stay as clearly documented placeholders and are not production-approved.

| File | Source URL | Creator | Licence / commercial use | Download date | Attribution | Model/property permissions | Current placement | Status |
|---|---|---|---|---|---|---|---|---|
| `public/site/photos/01.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Players hero (via site-content data) | Placeholder, unverified |
| `photos/02.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Analysis hero; Coaches screen data | Placeholder, unverified |
| `photos/03.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Academy hero | Placeholder, unverified |
| `photos/04.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Wellness hero | Placeholder, unverified |
| `photos/05.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown (shows several people) | Community hero | Placeholder, unverified |
| `photos/06.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | **Homepage template**, Analysis, Community | Placeholder, unverified. Homepage use is animation-dependent and is not replaced |
| `photos/12.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Safeguarding, Subpage, Community, Parents data | Placeholder, unverified |
| `photos/13.webp`, `14.webp`, `15.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Academy, Parents session plan screens | Placeholder, unverified |
| `photos/16.webp`, `18.webp` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown | Academy band, Analysis | Placeholder, unverified |
| `public/site/media/coaches-hero.jpg` | Unknown | Unknown | Unverified | Unknown | Unknown | Unknown; shows a coach and a young player | Coaches hero | Placeholder. **Junior imagery: do not approve without a model release** |
| `media/how-to-film.png` | ShiftUp render | ShiftUp (presumed) | Presumed owned, unconfirmed | Unknown | None | None needed (illustration) | Analysis stage, home | Illustration, owner to confirm |
| `media/3d-front-on.jpg` | ShiftUp 3D replay render | ShiftUp (presumed) | Presumed owned, unconfirmed | Unknown | None | None needed (rendered figure) | Analysis stage | Product render, owner to confirm |
| `media/net-clip-pose.png` | ShiftUp app capture | ShiftUp | Owned, but the stumps show a real club name | n/a | n/a | **Club name permission required** | Unused | Not used |

## B. Candidate assets (identified, NOT downloaded, NOT verified)

All candidates are on Wikimedia Commons. The Highgate, Abridge and Cockfosters files are by the uploader "Acabashi" and the descriptions state **CC BY-SA 4.0** (search snippet only). CC BY-SA allows commercial use but requires attribution and that adaptations be shared under the same licence. That share-alike condition needs an owner or legal decision before any cropped or graded version is used on a commercial site.

| Candidate | Source page | Creator | Licence (per snippet) | Attribution | Permissions | Intended placement | Status |
|---|---|---|---|---|---|---|---|
| Cricket gloves at Highgate Cricket Club, Crouch End | commons.wikimedia.org File:Cricket gloves at Highgate Cricket Club, Crouch End, London.jpg | Acabashi | CC BY-SA 4.0 | "Image by Acabashi, CC BY-SA" with link | Club ground, no faces. No model release needed unless people appear | Wellness (kit and preparation detail) | Candidate. Confirm licence on file page, download, decide on share-alike |
| Cricket kit bag at Abridge Cricket Club, Essex | File:Cricket kit bag at Abridge Cricket Club, Essex, England.jpg | Acabashi | CC BY-SA 4.0 | As above | As above | Community (grassroots club detail) | Candidate |
| Highgate Cricket Club wicket, Crouch End (02) | File:Highgate Cricket Club wicket at Crouch End, Haringey, London, England 02.jpg | Acabashi | Not stated in snippet | To be confirmed | Club ground | Community or Analysis | Candidate, licence not seen |
| Cockfosters Cricket Club blue helmet | File:Cockfosters Cricket Club blue cricket helmet at Cockfosters, London, England.jpg | Acabashi | CC BY-SA 4.0 | As above | Club ground | Analysis or Wellness | Candidate |
| Benalla District Cricket players practise | commons.wikimedia.org Category:Cricketers listing | Not seen | Not seen | Unknown | Identifiable players, possibly juniors | Academy | Candidate, licence and age of people unknown |

Not usable, noted so they are not picked up later: Adobe Stock results (paid, and the first is labelled AI-generated); wallpapers.com ("rights-cleared" is an unverified claim and many images show named professional players, which would imply endorsement); any ICC, cricket.com.au, Getty or broadcaster image.

## C. Remaining media requirements

1. A licensed daytime coaching photograph, ideally of adults, for Coaches and Academy.
2. Real net-practice footage or stills (a bowler or batter at nets) for the Analysis hero.
3. Warm-up and recovery photography for Wellness.
4. A grassroots club ground image with no identifiable juniors for Community and Clubs.
5. Written confirmation of the provenance of every file in section A, or replacement.
6. A decision on whether CC BY-SA assets are acceptable.

## D. Phase 04B changes to this register

- No new image file was added, downloaded or approved in Phase 04B. Hosts for Unsplash, Pexels, Pixabay, Wikimedia Commons and Openverse remain refused by the network allowlist, and they were not retried.
- Restored product showcases on Players, Coaches and Parents render the existing app screens and phone mock-up (HTML/CSS product UI, no photograph). The Parents showcase still uses `photos/13.webp` to `15.webp` on its session-plan screens (already listed in section A).
- Safeguarding keeps `photos/12.webp` as its hero placeholder (listed in section A). Pricing, Scores, FAQ, About, Our story and Contact use no photography.
- `/for-clubs`, `/for-players`, `/features/scores`, `/features/ai-coach` and `/players/*` are permanently redirected in `next.config.*` to the redesigned pages, so they render the media already listed above.
- Nothing in this register is approved for production.

## E. Phase 05 changes to this register

- No image or video file was added, downloaded or approved. The footage-first Today panel uses only the player's own existing latest-session clip when one exists; in the preview there is no clip, so the existing tile fallback shows. No stock footage or AI-generated photography was introduced.

## F. Phase 06 changes to this register

- No image, video, 3D model, HDRI or texture file was added, downloaded, purchased or approved. Network hosts for stock and Wikimedia sources remained refused and were not retried.
- The 3D replay ground now uses code-generated procedural textures only: mown grass stripes with fixed grain, a worn clay pitch strip and a sky gradient. They are drawn on a canvas at load from fixed constants, contain no photograph, no third-party pixels and no data. They are placeholders for licensed photographic textures and are not claimed to be photographic.
- The Net Lab pitch map, wagon wheel, ball-tracking pitch map, pose figure and comparison panel are vector or canvas drawings made in code. No licensed asset is involved.
- The 3D figure, stumps, bails and ground furniture remain the existing primitive geometry. No realistic player, bat, pad or helmet model was introduced.
- Nothing in this register is approved for production.
