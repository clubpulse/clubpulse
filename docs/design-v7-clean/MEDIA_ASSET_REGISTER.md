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

## G. Phase 06B and 07 technical asset register (human representation)

Inspected in the repository and workspace on 28 December 2026.

| Item | What was found | Licence as recorded | Deployment conditions and gaps |
| --- | --- | --- | --- |
| GVHMR (zju3dv) | Installed and working on the owner's Apple Silicon iMac at `~/Code/GVHMR`, patched for CPU inference, with weights, SMPL and SMPL-X files present locally (owner statement, 28 December 2026 status update; not verified from this workspace). Not in this repository, not in any commit, not in any archive. Integration code (server-side wrapper, off by default) exists: `netlab/netlab/gvhmr.py`, `src/lib/net-lab/contest/body.ts`, `bodyspec.ts`; flags `NETLAB_GVHMR_ENABLED`, `NETLAB_GVHMR_USER_IDS`. | GVHMR project registration complete (registered organisation Cricket Gratitude Shakti Ltd; registered product ShiftUp; Project Registration License v1.0, copyright 2026 ZJU3DV Group, Zhejiang University). An Ultralytics Enterprise Licence is held. | Local use only. No ShiftUp footage may be processed until the SMPL / SMPL-X grant is formal. Not deployed and not live. Owner to confirm the two flags are unset in production. |
| SMPL / SMPL-X body models | Present locally on the owner's machine only (owner statement). None in the repository or workspace. | **Formal commercial licence grant held (owner statement, 28 December 2026, Phase 10 brief).** This supersedes the earlier same-day entry that recorded the grant as pending. The grant document is not in the repository or workspace and its conditions have not been read or recorded here. | Do not bundle, upload, ship or deploy any restricted file or generated output, and do not process ShiftUp footage, until the grant's deployment, generated-output, model-distribution and client-side redistribution conditions are recorded here and the owner releases the work. The Phase 10 brief separately forbids processing footage, activating the wrapper and building direct reconstruction. |
| Man Base Character (rigged), Grab3D | `public/net-lab/models/batter_grab3d_man_base_web.glb`, licence file alongside, notice in `THIRD_PARTY_NOTICES.md`. Used by the Net Lab contest scene rig only. | CC0 1.0. Commercial use allowed, no attribution required. | The source discloses the base mesh and textures are AI-assisted (Meshy). It is a 3D model, not a photographic asset, but the owner should confirm it is acceptable under the "no AI-generated assets" policy. 44,999 triangles after decimation, 2.7 MB. |
| Replay viewer figure (`CricketGround3D`) | Primitive tapered limbs, torso, helmet with grille, pads, gloves and bat generated in code from the existing 33-point pose. | Own code. | Presentation only, not motion capture. |
| Textures | Grass, clay and sky are procedural canvas textures built from fixed constants. | Own code. | No photographic textures. |

Phase 06B changes: pavilion, stands, sight screen and trees removed from the replay ground; background is a graded dark horizon with matching fog. No asset was added, downloaded or bought.


## H. Phase 08B technical asset and licensing register (realistic 3D)

Checked in the workspace on 28 December 2026. Licensing is recorded in section G: GVHMR registration complete; Ultralytics Enterprise Licence held; SMPL and SMPL-X commercial grant held (owner statement, conditions not yet recorded). Installation, checkpoints and model files are no longer blockers (they exist locally on the owner's machine) and are not requested again.

| Item | State | What the replay viewer uses now |
| --- | --- | --- |
| GVHMR checkout, checkpoints, SMPL and SMPL-X files | Present on the owner's iMac only; not in this workspace or repository. Not requested again. | Not used. |
| Production GPU infrastructure | Not provisioned. Options costed in `GPU_HOSTING_AND_COST_PLAN.md`. | Not applicable. |
| GPU in this workspace | Absent. Only software WebGL (SwiftShader) is available for rendering tests. | Not applicable. |
| Man Base Character (Grab3D, CC0, AI-assisted base mesh) | Present in the repository. Rigged GLB, 44,999 triangles, 2.7 MB. | Realistic figure in the replay viewer, driven by the existing 33-point pose through `src/lib/replay/retarget.ts`. Owner approval for production use of an AI-assisted base mesh is still required. |
| Primitive figure | Present (code). | Lightweight fallback: used when the model cannot load or the device reports under 3 GB of memory. |

Remaining external blockers: recording the conditions of the SMPL / SMPL-X grant, suitable production GPU infrastructure, and independent verification of the production feature flags. Cricket-specific validation, output conversion and production integration are outstanding engineering work and are planned in `CRICKET_RECONSTRUCTION_VALIDATION_PLAN.md`, `GVHMR_INTEGRATION_PLAN.md` and `GPU_HOSTING_AND_COST_PLAN.md`.

The Grab3D model remains approved for development and prototyping only, not for final production use. The replay motion source is the existing 33-point pose through `src/lib/replay/motion-source.ts`; no restricted file or generated output is used anywhere in the repository.

Phase 09 note (28 December 2026): the Grab3D mesh is a development prototype, not an approved final production player. No photography, footage, model or font was added, downloaded or bought in Phase 09. Production feature-flag verification for the existing GVHMR wrapper is outstanding until independently confirmed. The replay motion source is the existing 33-point pose only.

## Phase 10 note

No photography, footage, fonts or other media were added in Phase 10. The native app still loads Barlow Condensed only; Inter is not bundled and adding it needs a dependency decision from the owner. The Grab3D mesh remains a development prototype, not an approved production player. Production feature-flag verification for the GVHMR wrapper remains outstanding.


Update (28 December 2026, 23:16): owner re-confirms GVHMR registration complete, Ultralytics Enterprise Licence held, SMPL and SMPL-X formal commercial licences held; GVHMR works on the owner's iMac at `~/Code/GVHMR` with CPU inference about 1.3 seconds per frame. The grant conditions are still not recorded here (the documents have not been supplied); the checklist is in `phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`, Step 1. Phase 10D is prepared and awaiting explicit owner approval. Restrictions on footage processing, wrapper activation, GPU provisioning, spend, merge and deploy are unchanged.

## I. Phase 11 media review (29 December 2026)
Facts only. No media was added, changed, downloaded or bought in Phase 11 stream A, and no money was spent. `git diff 3c780950 HEAD -- public` is empty for this stream.
- No remote photograph or footage URLs are referenced from `src` (the only external URL found is the onnxruntime-web script path, which is code, not media).
- Not previously listed in this register, present in the repository and in use: five Net Lab stills (`public/net-lab/stills/{crease,drs,ground,setter,setter-top}.jpg`, used by `src/components/net-lab-contest/Scene3D.tsx`, added in commit `69e84873`, "from the Claude Design PDF"), and the brand icon set (`public/brand/favicon-16/32/192/512.png`, `app-icon-1024.png`, `og-image-1200x630.png`). Their licence is not recorded in the repository. RC1 investigation (`rc1/MEDIA_PROVENANCE_REGISTER.md`): the Net Lab stills are computer renders of ShiftUp's own procedural three.js scene (commit message: textures procedural, no third-party licence; no people or third-party imagery visible; no render script recorded), so they are renders, not photography, and the owner should confirm how they were produced; the brand icons, logo files and Open Graph image are ShiftUp's own brand artwork from the December 2026 brand kit (`41a15c97`, `6ad3a500`), with authorship to be confirmed by the owner. Neither group is approved as third-party licensed media.
- No identifiable junior imagery was found in `public`. This is a filename and image-size check, not a visual audit of every pixel.
- Honest placeholders are retained; nothing was fabricated to fill the gaps in section C.
- RC2 update (`rc2/MEDIA_PROVENANCE_REGISTER.md`): re-searched history for authorship. The five Net Lab stills were added once in `69e84873` under the project account `clubpulse` (merged pull request), with the Grab3D model; no render script, tool or date is recorded anywhere in the repository. The brand kit logo files arrived in `f41afad3` and `41a15c97` (12 December 2026, applied by the Claude agent account from a supplied kit) and the Open Graph image in `6ad3a500`; the commits do not name the designer or owner. Both groups remain unverified records pending an owner declaration (template and questions in the RC2 register). No media was added, changed, downloaded or bought.

Update (29 December 2026, 15:11): owner makes a formal declaration that SHIFTUP holds the necessary commercial permissions to use the complete GVHMR, SMPL and SMPL-X modules without licensing restrictions on the intended commercial implementation. Commercial licensing approval is CLOSED as a blocker and is not asked about again. Local GVHMR processing, SMPL/SMPL-X reconstruction, existing checkpoints, cricket testing on consented footage, motion conversion, realistic rendering, 3D replay integration and development-only demonstrations are authorised. Remaining safeguards, unchanged: footage consent, privacy, safe model-output handling (pickle validation) and technical validation; estimated reconstruction is never described as exact motion capture; no paid GPU, production deployment, migration or production flag change. The owner also approves commercially cleared AI-assisted 3D assets for development and prototyping; the Grab3D CC0 model stays an interim asset and is not automatically the final production model.
