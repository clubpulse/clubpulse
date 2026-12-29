# GVHMR cricket pilot: status (updated 29 Dec 2026, 15:12)

Licensing: closed. The owner has given a formal declaration that SHIFTUP holds commercial permission for GVHMR, SMPL and SMPL-X for the intended implementation. It is no longer a blocker anywhere in the registers and is not asked about again.

Checked on the owner's iMac (read-only folder access): `~/Code/GVHMR` is installed with `.venv`, `mac_shim`, `run.sh`, and checkpoints for GVHMR, HMR2, ViTPose, YOLOv8x, SMPL (neutral, male, female) and SMPL-X neutral. The only existing output is the bundled tennis demo (`outputs/demo/tennis`). It proves the pipeline ran; it says nothing about cricket.

Why no cricket run yet:
1. The cloud workspace cannot execute the Mac environment (the `.venv` is macOS arm64) and the GVHMR folder is mounted read-only to this session. The run has to happen on the iMac by the owner, or after the desktop app grants a writable output folder and a macOS shell.
2. No cricket clips are in `inputs/` or anywhere I can see.
3. Footage consent still has to be recorded per clip. This is a safeguard, separate from licensing.

Next step: see `docs/design-v8/reconstruction/PILOT_RUNBOOK.md` on the V8 branch. Nothing here activates production flags, deploys model files or spends money.
