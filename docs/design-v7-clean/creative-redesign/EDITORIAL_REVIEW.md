# Editorial review (CR-F pages)

Scope: pillar pages, role pages, Pricing, Scores and the system pages. Checked by grep for clichés (unlock, elevate, revolutionise, seamless, game-changing, cutting-edge, supercharge, transform), em-dashes, emojis (`npm run lint:emoji` clean), and the superseded terms ("ten seconds on... energy", "Respect", £4.99). Result: none remain in rendered copy. Legal, commercial and safeguarding wording was not edited.

| Page | What changed | Claims removed or corrected |
|---|---|---|
| Analysis | Lead visual is the real 3D replay capture, then a ball-tracking result, then built SVG pitch map and wagon wheel labelled illustrative. Line art kept only as a small filming diagram. | Removed the pose section with placeholder angle values ("Elbow 66, Knee 153"). Removed the performance capture ("fire 12 days", contradictory comparison line). Net Lab is stated as simulated. Swing stated as video pixels, not metres. "First ten seconds" confirmed in `BallTrackClient.tsx`. |
| Academy | Hero crop shows the daily cricket question and levels. Drills and pathway carry photo slates. | Removed two captures that read "placeholder" and "coming soon". |
| Wellness | Four scales (sleep, mood, soreness, stress); no duration claim. Photo slate added. | Verified against the product copy corrected in `d7c45bcd`. |
| Community | Hero rebuilt as text plus photo slate; line art removed. "Applaud" is the reaction term. Feed capture cropped to the composer. | Removed the "Placeholder post" content from view. |
| Players | Hero photo slate with a phone capture; weekly journey uses cropped real captures. | "Ten seconds on sleep, soreness and energy" replaced by "Four ratings on sleep, mood, soreness and stress" (`a064670f`). 100 Scores = £1 retained. |
| Coaches | Hero capture cropped above a clipped panel; slate band added; replay row without line art. | Removed pitch-plan and trajectory art as lead visuals. |
| Parents | Hero slate (adults or kit only); two phone crops. Parent Pass price comes from the shared plan data (£2.99). | Consent crop excludes DOB, emergency contact and medical notes. |
| Pricing | No copy change; line art not present. | n/a |
| Scores | Removed the stumps and crease art from the Forest band. 100 Scores = £1 retained. | n/a |
| Safeguarding | Removed stumps and crease art; photo brief now requires no identifiable child unless a signed release exists. | Meaning of all six protections unchanged. |
| About | Photo slate given an adults-only brief and spec. | n/a |
| Our story | Wagon wheel art replaced by a clubhouse photo slate, no people required. | n/a |
| Get started, FAQ, Contact, Support, auth, legal, 404 | Read for terminology and clichés; no change needed. 404 keeps a small stumps mark (supporting). | n/a |

Open copy item left alone by instruction: the Waitlist 500 Scores bonus (defined in code).
