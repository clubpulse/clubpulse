# 3D replay failure investigation (29 Dec 2026)

Method: V8 dev server (webpack), headless Chromium 3 ways, route `/dev-preview/replay-3d?who=adult-player` (synthetic fixture), plus one fetch against the deployed preview. Software rendering only (Mesa llvmpipe). No GPU, phone or Safari testing.

## Confirmed
- With WebGL available (default flags and SwiftShader flags), the viewer renders: canvas 944x585, the rigged model chunk (`scene3d/rig`) and `/net-lab/models/batter_grab3d_man_base_web.glb` both return 200, no page errors, no fallback panel. The realistic rigged player draws, not only the primitive body.
- With WebGL disabled, the fallback panel appears ("3D replay unavailable on this device"), the only case where it should.
- On the deployed V8 preview, static files in `/net-lab/models/` are served (the licence text returned 200 with correct headers). The `.glb` itself was not fetched there, so its delivery on Vercel is inferred, not confirmed.
- Content-Security-Policy is `report-only` and permits same-origin fetches and `blob:` images, so it is not blocking model or texture loading.

## Not reproduced / still hypotheses
- The original failure the owner saw is NOT reproduced. Candidate causes, none confirmed: (a) the viewing device had WebGL unavailable or too many open contexts (the page also mounts other canvases); (b) a GPU memory or context-loss event with the 2048 shadow map and 45k-triangle model; (c) a deployment-only difference not testable from this shell.
- Not tested: real GPU, iOS Safari, Android Chrome, low memory, tab backgrounding, repeated mount/unmount for leaks. The cleanup code disposes renderer, controls, geometry and materials; leak behaviour was not measured.

## Presentation defects seen in the frame at rest (one still, not a motion review)
Arms look cut off at the shoulders, no bat is visible, the face reads as a dark block under the helmet, and the figure is small against the pitch. These may be the rest pose of the fixture rather than the rig; to be checked frame by frame before any change.

## Asset note for the owner
The model (Grab3D "Man Base Character", CC0) is AI-assisted: its base mesh and textures came from an AI image-to-3D tool. CC0 allows commercial use, but this conflicts with the project's earlier "no AI imagery" rule for photography. Decide whether the rule covers 3D assets. The SMPL-X body is the planned replacement and is not affected.

## Next
Frame-by-frame review of arms and bat; mobile-size render; context-loss simulation (`WEBGL_lose_context`); deployed-preview check in a real browser.

## Update 29 Dec 2026, 15:40 (frame by frame, camera, context loss)
Confirmed:
- The deployed preview serves the actual model: `/net-lab/models/batter_grab3d_man_base_web.glb` returned 200, `model/gltf-binary`, about 2.65 MB, starting with the glTF header. The model has no external texture files (textures are embedded); the sky and ground textures are drawn in code. Not confirmed on the deployed build: that it renders in a browser.
- Stepping the replay through 0, 15, 30, 45, 60, 75, 90 and 100 percent: in the original behind-the-batter camera the arms and bat are not visible at 0 to 30 percent and appear from about 60 percent. The primitive body (`?figure=lite`) shows the same, so the rig and model are not the cause; both draw the same pose from the same fixture.
- Cause of the "missing arms and bat" (strongly supported, not proven for every frame): the camera sat behind the batter, so the stance (hands in front of the body, bat tucked) was hidden by the torso. Moving the default camera to a close front three-quarter view makes the arms, gloves and bat visible at rest and through the shot. Orbit, zoom and playback controls are unchanged.
- Rig to landmark distance reported by the dev check: 109 mm at rest, 152 mm at 60 percent (wrist and ankle joints against the pose landmarks they follow). This measures presentation fit only; it is not an accuracy claim.
- Context loss: simulated with `WEBGL_lose_context`. Previously the fallback panel appeared at once. Now the viewer waits 4 seconds for the browser to restore the context; after restore the scene redraws fully with no panel; if it is not restored the panel appears. WebGL disabled still shows the panel.
Still hypotheses / untested: the original failure on the owner's device; real GPU, iOS Safari, Android; memory growth over repeated mounts; behaviour on a phone-width render.
Not done on purpose: no further polishing of the interim Grab3D model (to be replaced by an SMPL-X based body). Face reads dark under the helmet grille; accepted for the interim model.
