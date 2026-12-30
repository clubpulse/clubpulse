# Media provenance register (RC2)

Builds on `rc1/MEDIA_PROVENANCE_REGISTER.md`. This pass re-searched the repository for authorship, ownership and creation evidence. Nothing was downloaded, bought, generated or changed in `public/`. Only what the evidence shows is recorded; gaps are stated as gaps.

## What the repository shows (new in RC2)

| Asset group | Evidence found | Does it settle authorship or ownership? |
| --- | --- | --- |
| Net Lab stills (5): `public/net-lab/stills/{crease,drs,ground,setter,setter-top}.jpg` | Added once, in `69e84873` (16 December 2026, "Net Lab: contest UI from the Claude Design PDF (#312)"), committed under the project account `clubpulse` as a merged pull request, in the same commit as the Grab3D model (`public/net-lab/models/...`, CC0). The commit message says the textures are procedural and carry no third-party licence. No render script, tool, command or date of rendering exists anywhere in the repository (searched `scripts`, `tools`, `netlab`, `package.json`, docs and source for `stills`). Only reference in code: `Scene3D.tsx` (`stillSrc`). | No. The commit account shows who merged the pull request, not who rendered the images. The input is described as a design PDF, which is a brief, not an image source. |
| Brand icons, favicons, app icon, logo SVGs | Logo SVGs and Expo logo PNGs first added in `f41afad3` (12 December 2026, "Refresh branding: new SHIFTUP logo") and the brand kit copied into `public/brand` in `41a15c97` (same day, "Roll out December 2026 SHIFTUP brand guidelines"), both authored by the Claude agent account applying a kit; Open Graph image added in `6ad3a500` (13 December, `clubpulse`). The commit text calls it "Brand kit" and "brand guidelines". No licence, author or source field. | No. The commits show the kit was supplied to the session and applied; they do not name the designer, agency or tool that produced it. |

Classification (unchanged from RC1, now with the commit-account evidence added):
- Net Lab stills: unverified record. Content is consistent with renders of ShiftUp's own procedural scene. Not photography. Owner declaration required.
- Brand kit: ShiftUp brand artwork by content and commit history. Ownership rests on the owner's declaration below.
- Grab3D batter model: CC0, AI-assisted per the source licence file; disclosed in `THIRD_PARTY_NOTICES.md`. Owner's acceptability decision is already tracked in `MEDIA_ASSET_REGISTER.md`.

Nothing in this register claims a third-party licence, a purchase or a photographic origin for any asset.

## Questions for the owner

Net Lab stills
1. Who rendered the five stills (a person, a tool, or the Claude Design process), and on what date?
2. Were they rendered from the in-repository three.js scene, or from another source file or application? If another, where is that source and who owns it?
3. Did any step use an image-generation model or a third-party asset library? If so, name it and its licence terms.
4. Can the render command or source scene be added to the repository so the stills are reproducible?

December brand kit (logo SVGs, favicons, app icon, Open Graph image)
5. Who designed the kit (in-house, a freelancer, an agency or a tool), and when?
6. Does ShiftUp hold the copyright or an assignment/licence covering commercial use of the logo, wordmark, symbol and the tagline "Greatness starts here."?
7. Where are the editable source files kept (not in the repository)?
8. Were any fonts embedded or outlined in the artwork, and under what licence?

If any answer is "no" or "unknown", record it as an open item; do not describe the asset as owned or licensed until the declaration is signed.

## Owner provenance declaration (template)

```
Asset group:        [Net Lab stills | Brand kit | other]
Files:              [paths]
Created by:         [name / organisation / tool]
Date created:       [YYYY-MM-DD]
Method:             [e.g. rendered from in-repo scene with <command>; designed in <tool>]
Third-party material included: [none | list, with licence]
AI tools used:      [none | name, version, how used]
Ownership / licence: [ShiftUp owns | licensed from <party> under <terms>]
Source files kept at: [location]
Declared by:        [name, role]      Date: [YYYY-MM-DD]
```

## Status

| Item | Class |
| --- | --- |
| Net Lab stills: provenance record | Requires owner action (declaration) |
| Brand kit: authorship and ownership | Requires owner action (declaration) |
| Re-search of repository for further evidence | Implemented and verified (no further evidence exists) |
