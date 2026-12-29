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
