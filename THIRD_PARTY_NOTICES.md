# Third-party notices

## Cesium Man (Net Lab 3D replay figure)

- Title: Cesium Man, from the Khronos glTF Sample Assets (`Models/CesiumMan`)
- Source: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan
- Author: © 2017 Cesium (Analytical Graphics, Inc.)
- Licence: Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/legalcode
- Used in: `public/net-lab/models/cesium-man.glb`, loaded by `src/components/net-lab-contest/scene3d/rig.ts`
- Changes made: the embedded texture and the Cesium logo mark were removed; the mesh is recoloured with vertex colours (whites, skin, gloves, boots); the rig is posed in code with inverse kinematics for the batter, bowler, fielders and keeper; pads, gloves, helmet with grille, caps and the bat are generated in code and attached to its bones.

All other textures in the Net Lab scene (turf, pitch, stump wood) are generated procedurally in code; no other third-party assets are bundled.
