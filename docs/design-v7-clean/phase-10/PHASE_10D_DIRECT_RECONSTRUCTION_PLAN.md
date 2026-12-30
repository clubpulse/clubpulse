# Phase 10D: direct 3D reconstruction (local development workstream)

Status: **prepared, not started. Awaiting explicit owner approval.** Nothing in this document has been run. No ShiftUp footage has been processed. Direct reconstruction is not live and must not be described as live.

Licensing, as stated by the owner (28 December 2026, 23:16 update; supersedes every earlier "pending" entry): GVHMR registration complete; Ultralytics Enterprise Licence held; SMPL formal commercial licence held; SMPL-X formal commercial licence held.

Existing resources (owner statement): GVHMR installed and working at `~/Code/GVHMR` on the owner's Apple Silicon iMac; checkpoints present locally; CPU inference about 1.3 seconds per frame. Model acquisition and installation are not requested again. The motion-source contract already exists (`src/lib/replay/motion-source.ts`, `MotionClip`, layout `pose33` only).

## Constraints that apply throughout
- Keep the 33-point analysis engine and every analytical calculation and output unchanged. Direct reconstruction is presentation only.
- Do not invent finger positions, bat or ball trajectories, or ball-release information.
- Preserve root movement, body rotation and source timestamps.
- Report image-space alignment (reprojection against the clip) separately from 3D accuracy. Alignment to the image is not evidence of correct depth or world position.
- Do not activate the production GVHMR wrapper. Do not provision GPU infrastructure or spend money. Do not merge or deploy.
- No model file, checkpoint, `.pt`, `.npz`, `.pkl`, SMPL or SMPL-X file, or generated output goes into the repository, GitHub, an artifact or any upload. Outputs stay under `~/Code/GVHMR` or a git-ignored local folder outside the repository.
- Production feature-flag verification (`NETLAB_GVHMR_ENABLED`, `NETLAB_GVHMR_USER_IDS`) and safe deserialisation of `hmr4d_results.pt` (a pickle) remain outstanding requirements; no production path is built in 10D.
- Phase 10 native redesign proceeds independently and is not delayed by this workstream.

## Step 1: verify the granted licence conditions (owner, before anything else)
I have not seen the grant documents, so I cannot verify the conditions; I can only list what must be recorded. The owner supplies the text or a written summary, and the register is updated from it. Record, for each of SMPL, SMPL-X, GVHMR (and its licence version) and Ultralytics:
1. Licensee, licence version and date; whether it names ShiftUp or Slough-based operator.
2. Permitted processing: commercial use, on whose footage, including junior footage; development versus production; number of seats or machines.
3. Permitted hosting: local, owner-controlled cloud GPU, third-party GPU provider; geography.
4. Generated outputs: whether body parameters, meshes, renders and motion data may be stored, shown to users, and shipped to clients; attribution required.
5. Redistribution: whether any model or derived asset (including a rigged SMPL mesh) may be delivered to a browser or app; whether only renders or compact animation records may be.
6. Sub-licensing, resale, and use in training or evaluation of other models.
7. Termination, audit and reporting conditions.
Gate: Steps 3 onward do not start until items 1 to 4 are recorded. Step 8 (rendering) does not start until item 5 is recorded.

## Step 2: review the local GVHMR installation (on the iMac)
Read-only review. Record: git commit of `~/Code/GVHMR`, local patches for CPU inference, Python and torch versions, which checkpoints are present (names and sizes, not contents), how SMPL and SMPL-X files are located, the demo command that works, and the output layout (`hmr4d_results.pt`). Confirm the machine has no network upload from this folder (no sync service pointed at it).

## Step 3: 12-clip cricket validation pilot
Use only appropriately consented footage held locally. Juniors: only with written parental consent covering this use; otherwise adults only. No footage leaves the iMac. Clip set (suggested): 6 batting (front-foot drive, back-foot defence, pull, sweep, left-hander, right-hander) and 6 bowling (pace and spin, both arms, one wide camera angle), each 3 to 8 seconds, fixed camera, mixed clothing. Because CPU inference is about 1.3 s per frame, a 5 second clip at 30 fps is about 195 seconds; use 15 or 30 fps sampling to keep the pilot practical. Record clip metadata in a local sheet (no names, no faces in anything committed).

## Step 4: evaluate batting and bowling quality
Per clip, record: root path plausibility (no drift or foot sliding beyond a stated threshold), foot contact, rotation continuity, bowling arm and release-phase continuity, temporal jitter, occlusion handling, and failures. Score image-space reprojection error separately from a manually reviewed 3D plausibility rating, and state plainly that the second is judgement, not measurement. Compare against the existing 33-point output for the same frames.

## Step 5: extract and convert output to the motion-source contract
Run on the iMac with a loader that does not unpickle untrusted data: read only files produced by the local run, load with `torch.load(weights_only=True)` or convert in an isolated process, validate shapes and finite values, then write a compact JSON clip (joint positions in `PLAYER_FRAME`, rotations as quaternions, root translation and orientation, per-frame confidence if available, original timestamps). Map SMPL 24 joints to the viewer layout without adding fingers, bat or ball. Mark any frame the converter fills in as `interpolated`. Extend `JointLayout` only in a development-only way and add unit tests with synthetic data (never real output).

## Step 6: development-only GVHMR motion adapter
A local script and adapter behind a development-only switch that reads the converted JSON from a git-ignored folder. It must not be reachable in production, must not call the existing production wrapper, and must fail closed if the flag or file is absent. No uploads, no API route, no database storage.

## Step 7: SMPL and SMPL-X rendering evaluation
Only after licence item 5 is recorded. Compare: (a) the existing rigged character driven by the converted record (no restricted files in the browser); (b) a local-only SMPL or SMPL-X render for evaluation stills and video that stay on the iMac. A browser or app delivery of the body model itself is out of scope unless the grant explicitly permits it.

## Step 8: compare against the 33-point replay
Side-by-side, same clip, same camera, same timestamps. Judge: root path, body rotation, foot contact, bowling action, smoothness, and visual clarity at phone sizes.

## Step 9: playback synchronisation and fidelity
Check frame-time alignment to the source video (maximum drift, dropped or duplicated frames), speed changes, scrubbing, and loop behaviour; confirm timestamps are preserved from source.

## Step 10: document
Performance (seconds per frame, memory, thermal), limitations, failure modes, per-clip results, licence conditions as recorded, and production requirements: GPU hosting and cost (existing plan, no spend), safe deserialisation, flag verification, privacy review and DPIA, junior safeguards, retention of body parameters, and deletion.

## Deliverables
Licence conditions register entry; installation review note; pilot results sheet and summary (no footage, no outputs committed); converter and adapter code with synthetic-data tests; comparison write-up; limitations and production-requirements document.

## Approval
Please reply with explicit approval to start 10D, and supply the grant conditions (Step 1). Until then nothing is run.
