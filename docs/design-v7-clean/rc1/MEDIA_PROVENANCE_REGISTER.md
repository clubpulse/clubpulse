# Media provenance register (RC1): Net Lab stills and brand icons

Scope: the two groups the Phase 11 report left unresolved. Method: git history (`git log --follow`, commit messages and diffs), image metadata (Pillow; no `exiftool` installed), and viewing each file. Nothing was downloaded, bought or changed. No file was approved as third-party licensed; none is claimed to be.

## Net Lab stills (five files)
Files: `public/net-lab/stills/{crease,drs,ground,setter,setter-top}.jpg`, used only by `src/components/net-lab-contest/Scene3D.tsx` (`stillSrc`) as a same-size placeholder shown while the three.js scene loads, and as the reduced-motion fallback.

| Evidence | Finding |
| --- | --- |
| First and only commit | `69e84873`, 16 December 2026, "Net Lab: contest UI from the Claude Design PDF (#312)". The earlier register entry quoted this subject line; the PDF is a design brief, not a source of these images. |
| Commit message | Describes "a pre-rendered still of the same scene with the data drawn over it" and states "Textures are procedural (no third-party licence)". |
| Metadata | No EXIF, no camera, no software tag other than the JPEG encoder comment `Lavc60.31.102` (libavcodec, i.e. produced by an ffmpeg-based export). No author or licence field. |
| Content (viewed) | Computer-rendered views of a cricket pitch and an oval: close crease, DRS view of two sets of stumps, full ground, and field-setter views. Procedural grass stripes and pitch texture. No people, no faces, no club names, no logos, no photographic content. |
| Third-party material visible | None identifiable. The scene's rigged batter (Grab3D, CC0, AI-assisted, in `THIRD_PARTY_NOTICES.md`) does not appear in any still. |
| Generation record | Not in the repository: no script, no command, no date of render. |

Classification: **Unverified record; content consistent with original ShiftUp renders of its own procedural scene.** They are renders, not photography, and must never be described as photography. Not AI-generated photographic imagery on the evidence seen. Remaining step (owner): confirm they were rendered by ShiftUp from the in-repo scene, and, if so, add the render command to the repository. If the owner cannot confirm, they are low-impact to replace (a plain Ink placeholder behind the data overlay); I did not replace them because that changes the loading appearance of a live feature and the evidence points to original work.

## Brand icons and logo files
Files: `public/brand/favicon-16.png`, `favicon-32.png`, `favicon-192.png`, `favicon-512.png`, `favicon.ico`, `favicon.svg`, `app-icon-1024.png`, `og-image-1200x630.png`, and the logo and symbol SVGs.

| Evidence | Finding |
| --- | --- |
| Icons, logo SVGs, app icon | Added in `41a15c97` (12 December 2026), "Roll out December 2026 SHIFTUP brand guidelines": "Brand kit copied into public/brand". A supplied brand kit, applied by the project. |
| Open Graph image | Added in `6ad3a500` (13 December 2026) with the social metadata. |
| Metadata | No EXIF or author fields. |
| Content (viewed) | The ShiftUp dotted-ring symbol, the "shiftup" wordmark and the line "Greatness starts here." on Ink, in Lime, Cream and Pink. Typography and the ShiftUp mark only. No photography, no third-party marks, no people. |

Classification: **Original ShiftUp brand artwork (history and content agree); ownership rests on the owner's brand kit.** Nothing here involves third-party licensed material. Remaining step (owner): confirm the brand kit's authorship (agency, designer or in-house) and keep the source files. The logo itself is protected and unchanged.

## Summary
| Asset | Class | Production approval |
| --- | --- | --- |
| Net Lab stills (5) | Unverified record; original renders by content | Retain as renders pending owner confirmation of how they were produced; never described as photography |
| Brand icons, logo, OG image | Original brand artwork by history and content | Retain; owner to confirm brand kit authorship |

Other media (`public/site/photos/*`, `coaches-hero.jpg`, etc.) are unchanged from `MEDIA_ASSET_REGISTER.md` section A and remain unverified placeholders. No AI-generated photographic replacement was introduced and no expenditure was incurred.
