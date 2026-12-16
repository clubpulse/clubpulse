# Third-party notices

## Man Base Character (Net Lab 3D replay figure)

- Title: "Man Base Character" (rigged version), by Grab3D
- Source: https://grab3d.com/models/characters/man-base-character/
- Licence: CC0 1.0 Universal (public domain dedication), https://creativecommons.org/publicdomain/zero/1.0/. No attribution is required; it is given here anyway.
- AI disclosure (from the source's own licence file): AI-assisted. The base mesh and textures were generated with an AI image-to-3D tool (Meshy), then cleaned up, scaled, textured and checked in Blender by the author. The licence text is kept next to the model in `public/net-lab/models/batter_grab3d_man_base_web.LICENSE.txt`.
- Used in: `public/net-lab/models/batter_grab3d_man_base_web.glb`, loaded by `src/components/net-lab-contest/scene3d/rig.ts`. Swapping the figure is a change to the `RIG` block at the top of that one file.
- Changes made by SHIFTUP: the Icosphere helper mesh was removed, the rest pose was reset, the walk and run clips were dropped, and the mesh was decimated from 262,348 to 44,999 triangles. In the app the kit is recoloured with vertex colours (whites, gloves, boots; the head keeps the model's own texture), the figure is posed in code, and the pads, helmet with grille, caps and the bat are generated in code and attached to its bones.

All other textures in the Net Lab scene (turf, pitch, stump wood) are generated procedurally in code; no other third-party assets are bundled.
