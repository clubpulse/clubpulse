# GPU hosting and cost plan (comparison only)

Status: **no infrastructure provisioned, no account opened, no money spent.** Direct reconstruction is not live and processing of ShiftUp footage through GVHMR stays blocked by the owner's instruction. The SMPL / SMPL-X grant is now stated as held (28 December 2026); its conditions are not yet recorded and no work is released.

## 0. Measured versus assumed

| Kind | Item |
| --- | --- |
| Reported by the owner (not re-measured here) | CPU inference on an Apple Silicon iMac, patched, about 1.3 s per frame; 312-frame tennis sample works; about 7 px image-space deviation on a player about 405 px tall |
| Measured in this repository | Nothing about GVHMR speed. The workspace has no GPU, no GVHMR and no model files |
| Public list prices (looked up 28 December 2026; re-check before any decision) | RunPod Pods L4 about $0.69/hr; Modal L4 about $0.80/hr, T4 $0.59/hr, A10 $1.10/hr, billed per second; AWS eu-west-2 on-demand g6.xlarge (L4) about $1.02/hr, g5.xlarge (A10G) about $1.28/hr, with spot far lower but interruptible |
| Assumptions (labelled below, to be replaced by a benchmark) | GPU memory use, GPU time per frame, model load time, cold start, clip length mix, volumes |

Every cost in this document is an estimate built on the assumptions in section 3 and must not be quoted as a measured result.

## 1. Reuse first: existing Net Lab infrastructure

- The repository has a separate Python service (`netlab/`) that already accepts a clip by signed URL from allow-listed hosts, runs analysis, and posts results back to allow-listed callback hosts. It holds no database credentials, and has a time and frame cap for the GVHMR path (600 frames, 20 s, 240 s timeout) and a graceful fall-back to pose-based placement.
- The repository does not record where that service is hosted or whether it has a GPU. **Owner to confirm** where it runs and whether a GPU host is already paid for.
- If a GPU host already exists and is paid for, reuse it: no new spend, existing queue and callback pattern. If it is CPU only, GVHMR on CPU is about 1.3 s per frame on the owner's Mac, so a 150-frame clip would take about 3 to 4 minutes (reported rate, not tested on a server).
- Interim option after licensing clearance only: a small local batch queue on the owner's own machine costs nothing extra but is unsuitable for user or junior footage (data protection, availability, no audit trail). It would be limited to licensed, consented evaluation clips.

## 2. Options compared

| Option | Type | Fit | Main concerns |
| --- | --- | --- | --- |
| Existing Net Lab host | Already in place (to confirm) | Best if it has a GPU or can take one with no new contract | Unknown hosting and capacity; shares a service with the main analyser, so isolate GVHMR as its own worker |
| RunPod | Pods (dedicated) and Serverless (per-second, scale to zero) | Cheap, 24 GB cards available; serverless suits bursts | Use Secure Cloud only, not Community Cloud, for personal data; confirm region and a data processing agreement; confirm GDPR transfer terms |
| Modal | Serverless Python functions, per-second billing, scale to zero | Simple queue and retry model, good for bursty jobs; region pinning available at a price multiplier | Needs UK/EU region pinning for data residency (multiplier applies); GPU functions are preemptible on the published terms |
| Vast.ai | Marketplace of third-party hosts | Cheapest in principle | Hosts are third parties, some on consumer hardware. Not suitable for ShiftUp footage, least of all juniors. Not priced here |
| AWS | EC2 on demand or spot, or Batch / SageMaker | London region (eu-west-2) with a mature data processing agreement; strongest on compliance | Highest cost per hour; slower to start an instance; spot can be interrupted; more engineering |
| Other on-demand GPU clouds | Various | Only if one offers UK/EU residency and a data processing agreement at lower cost | Do not evaluate further until the licence and the volume justify it |

Recommendation for the owner's decision, not an action: reuse the existing host if it can take a GPU; otherwise compare a UK or EU region on AWS and Modal (or RunPod Secure Cloud) on one benchmark and a signed data processing agreement.

## 3. Assumptions (to be replaced by measurement)

- Clip: 3 to 10 s at 30 fps, so 90 to 300 frames; typical 150.
- GPU memory: GVHMR runs a person detector, a ViTPose-H pose model, an HMR2 feature extractor and the GVHMR network. Assumed peak about 12 to 16 GB; **plan for a 24 GB card** (L4, A10G, RTX 4090 class) until measured. 16 GB cards (T4) may be too tight.
- GPU time per frame: assumed 0.05 to 0.25 s on an L4/A10-class card (the owner's CPU figure is 1.3 s per frame, so a 5 to 25 times speed-up is assumed, not measured).
- Per-job fixed time (model load, video decode, extraction): assumed 20 to 60 s.
- Per-job GPU seconds: low 35 s, middle 68 s, high 120 s.
- Cold start (container pull, weights to GPU): assumed 30 to 120 s for serverless; none for an always-on pod. Weights are large (several GB), so they should sit on a network volume or baked into the image, not be downloaded per job.

## 4. Cost per reconstruction (assumption-based)

GPU time only, at 68 s (middle case), by public price:

| Price basis | Low 35 s | Middle 68 s | High 120 s |
| --- | --- | --- | --- |
| Modal L4, $0.80/hr | about $0.008 | about $0.015 | about $0.027 |
| AWS g6.xlarge on demand, $1.02/hr (if an instance is already running) | about $0.010 | about $0.019 | about $0.034 |
| RunPod pod L4, $0.69/hr | about $0.007 | about $0.013 | about $0.023 |

Excluded: storage, egress, retries, queue, monitoring, engineering time, idle time, tax, and any currency conversion (prices are in US dollars).

## 5. Monthly cost at different volumes (middle case, serverless, scale to zero)

| Reconstructions per month | GPU hours | At $0.80/hr | At $1.02/hr |
| --- | --- | --- | --- |
| 100 | about 1.9 | about $1.5 | about $1.9 |
| 1,000 | about 18.9 | about $15 | about $19 |
| 10,000 | about 188.9 | about $151 | about $193 |

If an always-on instance is used instead (no cold start), the cost is the full month regardless of volume: about $746 per month for AWS g6.xlarge on demand (730 h at $1.0216), about $504 for a RunPod L4 pod at $0.69, about $584 at $0.80. Always-on only makes sense at volumes where the serverless line would exceed it, or if cold starts are unacceptable. The figures exclude storage and everything in the exclusion list above.

## 6. Architecture (design only)

1. Upload goes to existing storage, as for Net Lab today.
2. The web app creates a job row and enqueues a message (job id, signed read URL, expiry). No video bytes in the queue.
3. A worker pulls the job, fetches the clip, runs GVHMR, extracts the compact animation (see the integration plan), writes it to storage, posts a signed callback, and deletes working files.
4. The queue is at-least-once with an idempotency key per job id; a retry never double-writes the result.
5. Retries: up to 2, with exponential back-off, on transient failures (GPU out of memory, spot interruption, network). No retry on a deterministic failure (no person found, wrong frame rate); the user gets the existing pose-based replay.
6. Time and size caps per clip as the existing wrapper (600 frames, 20 s, 240 s timeout), checked before spending GPU time.
7. Dead-letter list and an alert on job failures and queue age. A daily spend cap and a concurrency limit in the platform, so a bug cannot create a large bill.

## 7. Benchmarking methodology (after licence clearance, on licence-clean material)

- Material: the owner's own non-ShiftUp clips, or consented cricket evaluation clips under the validation plan; never user or junior footage.
- Record per job: wall time, GPU time, peak GPU and host memory, model load time, cold start, frame count, fps, failures.
- Run each GPU type at least 10 times per clip length (3, 6, 10 s), report median and 90th percentile, and test concurrency of 1, 2 and 4.
- Report measured and assumed numbers in separate columns. Replace section 3 with the results.

## 8. Storage

- Source video (temporary), working frames (temporary), result animation (about 55 KB for 300 frames, see the integration plan), logs.
- Model weights: several GB, one copy on a network volume or in the image. Weights are restricted assets and stay on the worker host only, never in the repository or a public bucket.
- Estimated persistent storage for results is negligible; the cost driver is temporary video and weights.

## 9. Security, privacy and retention

- Worker has no database credentials. It can fetch only from allow-listed hosts and post only to allow-listed callbacks (as `netlab/` does today), over https.
- Per-job short-lived signed URLs; the worker runs in a sandbox with no inbound ports; secrets are not in the image.
- Encrypt in transit and at rest. Region: UK or EU only; no use of community or third-party-owned hosts for ShiftUp footage.
- Retention: delete the source video from the worker as soon as extraction finishes and at most 24 hours after a failure; delete intermediate files at job end; keep only the compact result and a minimal audit log (job id, time, outcome, no video). Set a storage lifecycle rule as a backstop.
- Deletion: when a user deletes a clip or account, the clip, the result and the audit pointer are deleted, and the worker is never the system of record.

## 10. UK data protection

- Video of a person is personal data; a body motion record derived from it is still personal data. The lawful basis, purpose, retention and the platform and any GPU provider as a processor need a documented data processing agreement. Check international transfers if the provider is outside the UK, and the addendum for transfers.
- Carry out a data protection impact assessment before any production use. It is likely required for systematic processing of images of children.
- Be transparent: tell users what is processed, why, where and for how long, in plain wording, with no claim of exact body reconstruction.
- Respect data subject rights: access, deletion, objection. The deletion path above must work end to end.
- Do not train on, or share, user footage or derived motion.

## 11. Junior footage safeguards

- No junior footage is processed until parent or guardian consent, club and safeguarding lead agreement and the DPIA are complete, and the existing eligibility and under-18 controls (including `UNDER_18_LOCK_ENABLED`) are respected and left unchanged.
- No processing on third-party-owned hardware. No retention of junior source video beyond the job. No public or cross-club sharing of reconstructions of juniors by default.
- A reconstructed figure must not look like a likeness of a child: use a neutral stand-in body, not one fitted to the child's appearance; do not infer sensitive characteristics.
- Access to junior results is limited to the verified parent or guardian, the child where the existing rules allow, and the coach and club role already permitted.

## 12. What is needed from the owner

1. Where the Net Lab service runs today, and whether it has or can take a GPU.
2. Whether the licence grant is expected and its date.
3. Expected monthly clip volume (to choose serverless or always-on).
4. A spend ceiling and approval before anything is provisioned.


Update (28 December 2026, 23:16): owner re-confirms GVHMR registration complete, Ultralytics Enterprise Licence held, SMPL and SMPL-X formal commercial licences held; GVHMR works on the owner's iMac at `~/Code/GVHMR` with CPU inference about 1.3 seconds per frame. The grant conditions are still not recorded here (the documents have not been supplied); the checklist is in `phase-10/PHASE_10D_DIRECT_RECONSTRUCTION_PLAN.md`, Step 1. Phase 10D is prepared and awaiting explicit owner approval. Restrictions on footage processing, wrapper activation, GPU provisioning, spend, merge and deploy are unchanged.

Update (29 December 2026, 15:11): owner makes a formal declaration that SHIFTUP holds the necessary commercial permissions to use the complete GVHMR, SMPL and SMPL-X modules without licensing restrictions on the intended commercial implementation. Commercial licensing approval is CLOSED as a blocker and is not asked about again. Local GVHMR processing, SMPL/SMPL-X reconstruction, existing checkpoints, cricket testing on consented footage, motion conversion, realistic rendering, 3D replay integration and development-only demonstrations are authorised. Remaining safeguards, unchanged: footage consent, privacy, safe model-output handling (pickle validation) and technical validation; estimated reconstruction is never described as exact motion capture; no paid GPU, production deployment, migration or production flag change. The owner also approves commercially cleared AI-assisted 3D assets for development and prototyping; the Grab3D CC0 model stays an interim asset and is not automatically the final production model.
