# Product claims register (authenticated application)

Status: **V** = verified in source (not exercised in a rendered app), **P** = partly supported, **N** = not verified, **X** = do not claim. Extends the Phase 3 register; the public-site claims remain in `docs/design-v7/phase-3/PRODUCT_CLAIMS_REGISTER.md`.

| # | Claim a page could make | Status | Evidence and note |
|---|---|---|---|
| 1 | Film a clip and get a technique read on your phone | V | In-browser pose reading (RTMDet and RTMPose-m); exact device support not tested |
| 2 | Your video does not leave the device | P | True for pose and ball tracking per code comments. Upload, live session, Net Lab clips (`net-lab-clips` bucket) and coach review paths store media; keep claim to the specific feature |
| 3 | Frame by frame controls | V | Previous and Next frame, scrubber |
| 4 | Skeleton overlay | V | Overlay canvas |
| 5 | Annotation tools (draw, angle) | N | Not found; do not claim |
| 6 | Side-by-side comparison | N | Panel exists in source; not traced |
| 7 | 3D replay | V (in app) | `/analyse?view=3d`. Public copy removed in Phase 3; owner decision (P4-07) |
| 8 | Ball tracking and pitch map | P | Net Lab, early access, in-browser |
| 9 | Delivery speed in km/h | P | "Rough estimate", uncalibrated. Show as estimate only |
| 10 | Technique score out of 100 | P | Rules of thumb, "not validated biomechanics". Label as a guide |
| 11 | Detects illegal bowling actions | X | Source disclaimer: "not a ruling on whether an action is legal" |
| 12 | Personalised drills | P | Deterministic by weakest metric; about four lessons |
| 13 | Personalised practice plan | P | AI plan using latest analysis when the player or coach requests it; not automatic; not run here |
| 14 | Full Academy curriculum (3 levels, 60 lessons) | X | 60 lessons exist in the structure; 20 are written (Foundation) |
| 15 | AI coach knows your stats | P | Last 8 activities, wallet, streak and 5 latest analyses |
| 16 | AI coach is part of your plan / free | P | Binary paid gate; policy undecided (commercial register) |
| 17 | Wellness check-in and trend | V | Four questions, trend after three check-ins |
| 18 | Wellness is private | N | Who can read readiness data not verified |
| 19 | Wellness is available to juniors | N | Content for under-13 exists; nav hides it |
| 20 | Injury prediction or medical advice | X | None found; prompts forbid diagnosis |
| 21 | Community with feed, partnerships, challenges | P | Built; closed at launch unless `COMMUNITY_ENABLED` |
| 22 | Juniors can use Community or messaging | X | Off by flag; safeguarding lead sign-off required |
| 23 | Book DBS-verified coaches | V | `coachHasValidDbs` gates profile |
| 24 | Book qualified coaches | N | Qualification checks not found on this path |
| 25 | Coach reviews your clip or 3D replay | P | Product exists; access, retention and revocation not verified |
| 26 | Earn and spend Scores | V | Wallet, marketplace, gift cards; rate conflict unresolved |
| 27 | 500 Scores = 1 pound | N | Conflicts with 100 per pound elsewhere |
| 28 | Fixtures, availability and team selection | P | Parked at launch |
| 29 | Notifications | P | Only through Community |
| 30 | Delete my account in the app | N | UI not located |
