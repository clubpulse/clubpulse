# Editorial audit (player-facing strings in scope)

Audit only; no copy was changed. Exact existing wording is quoted from source. Alternatives are suggestions for the creative and editorial owner. Rules applied: British English, no emojis, no em-dashes in UI copy, calm plain voice, accurate cricket terms, no claim the product cannot support. Strings in data files (`academy.json`, `wellness.json`) were sampled, not read in full; a full read is recommended before Phase 7.

| ID | Where | Existing wording | Issue | Suggested alternative |
|---|---|---|---|---|
| E1 | Home, Today | "Ready for nets, {name}?" | Assumes nets today; fine for tone | "Good to see you, {name}." or keep |
| E2 | Home, Today | "This week at nets" | Counts technique sessions and loose analyses, not nets | "This week" with "Sessions filmed" |
| E3 | Home, Today | "Next up: Film a clip" / "Next up: {fixture}" | Fixture link is to a parked page | Hide link when fixtures are off |
| E4 | Home, Progress | "Clips analysed" with sub "Where my marks are heading" | Capped at 30; "marks are heading" implies a trend | "Recent clips" and "Your latest marks" |
| E5 | Home, Progress | "Open my last clip" | Opens generic Analyse | "Open my latest result" (and link to it) |
| E6 | Home, Schedule | "No fixtures listed yet." | Also shown on error | "No fixtures to show." plus a separate "We could not load your fixtures. Try again." |
| E7 | Analysis | "Choose a video file." | Fine | keep |
| E8 | Analysis | "We could not read that session. Please try again." | No cause | "We could not read that video. Check it plays on your device, then try again." |
| E9 | Analysis | `LOW_CONFIDENCE_MESSAGE` "try again: film side-on with your whole body in frame" | Lower-case lead and colon; reads as a fragment | "Try again. Film from the side with your whole body in frame." |
| E10 | Analysis | `LOW_FPS_MESSAGE` "film at normal speed for a better reading" | "reading" is vague; may confuse with slow motion | "Film at normal speed. Slow-motion clips can give a poor reading." (only if that is the cause) |
| E11 | Analysis | Metric "Bowling arm straightness" | Sounds like a legality test | "Arm extension at release" with "single camera estimate" beside the number |
| E12 | Analysis | "Release speed is a rough estimate..." | Honest but separate from the number | Put "about" and a range beside the km/h value |
| E13 | Analysis | Technique mark /100 | Unvalidated ranges | "Technique mark (guide)" |
| E14 | My Progress | Series "Delivery speed" km/h with delta | Implies precision | "Estimated release speed" or remove delta |
| E15 | Academy progress | "Lowest mark: {label} ({score})" | Score unexplained | "Your weakest area: {label}" |
| E16 | Academy progress | "Film a clip in Analyse and your lowest mark will show here." | Fine; says what to do | keep |
| E17 | Coach AI | "Personal cricket coaching based on your stats" | Claims personal; based on last 5 analyses and activity | "AI coach. Answers use your recent activity and analyses." |
| E18 | Coach AI | "Ask anything about your game, fitness or Scores." | Fine | keep, add "Not medical advice." |
| E19 | Coach AI | Chip "What should I eat before a match?" | Invites diet advice | "How should I warm up before a match?" |
| E20 | Coach AI | `PAID_FEATURE_MESSAGE` "This is part of a paid plan. See My plan on the SHIFTUP website." | Sends the player away; "My plan" page is `/plan` which depends on a switch | Decide with the commercial owner; align the wording with what a player can do in the app |
| E21 | Coach discovery | "Book 1-on-1 or group sessions with qualified coaches" | "qualified" not enforced; DBS is | "with DBS-verified coaches" |
| E22 | Coach profile | "DBS verified" | Accurate where `coachHasValidDbs` holds | keep; add check date if available |
| E23 | Coach discovery | "Awaiting confirmation" | Who and when unknown | "Waiting for your coach to confirm" |
| E24 | Coach discovery | "You have no bookings yet. Browse sessions to get started." | Fine | keep |
| E25 | Community | "The network is not open yet, so there is nothing to read or post." | Fine but "network" is undefined | "Community is not open yet." |
| E26 | Community (juniors) | "The senior Community is not open to junior accounts" | Clear; tone to be agreed with safeguarding lead | review with the lead |
| E27 | Wellness | "How are you today? Four taps. 5 is always the good end of the scale." | Fine, plain | keep |
| E28 | Wellness | "Low days are normal... If it keeps going, talking to someone helps. Support is one tap away." | Supportive; check against safeguarding and crisis guidance | review with safeguarding lead |
| E29 | Scores | "Spendable Scores in your wallet" | Clear | keep |
| E30 | Scores | "Swap Scores for rewards, gift cards, merch and kit discounts." | Kit discounts are parked at launch | build the list from open pages |
| E31 | Nav / pillars | Names "Net Lab", "NET LAB · EARLY ACCESS" | Uppercase with a middle dot | "Net Lab (early access)" |

## Style findings

- **P4-85 (P2)** Several strings use the middle dot as a separator (`{a} · {b}` in lists). Acceptable but keep one convention.
- **P4-86 (P2)** Capitalisation is mixed: "Net Lab", "NET LAB", "Coach AI", "Ask Coach AI", "Coach" (in the prompt "SHIFTUP Coach"). Pick one name for the assistant.
- **P4-87 (P2)** "Marks", "mark", "score", "Scores" (currency) coexist. "Score" for technique and "Scores" for rewards collide. Prefer "Technique mark" for analysis and keep "Scores" for rewards.
