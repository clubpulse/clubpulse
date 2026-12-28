# Age assurance specification (investigation only)

Status: proposal for owner decision. Nothing in this document is implemented. No verification provider is introduced, no identity document is collected, onboarding is not modified, and the existing fail-closed rule for an unknown date of birth stays.

Not legal advice. Regulatory points below come from public ICO and Ofcom material and should be confirmed with a data-protection adviser before any build.

## 1. What the platform needs age for
- The two restricted features (Wellness, Coach AI) must be unavailable to under-18 accounts regardless of consent.
- Junior safeguarding rules elsewhere (DBS, consent, messaging, community bands) rely on knowing who is a child.
- The platform is a cricket development product for clubs, coaches, parents and players; it is not an adult-content service. The harm being managed is a child reaching features designed for adults and the collection of children's data, not exposure to pornography or similar primary priority content.

## 2. Regulatory frame (to confirm)
- **UK GDPR and the ICO Children's code.** A child under 18 is in scope of the code if the service is likely to be accessed by children. The ICO's age assurance opinion (renewed January 2024; the ICO says it is under review after the Data (Use and Access) Act became law on 19 June 2025) expects the level of certainty about age to match the risk to children from the processing. Where risk is high and age is not established, either apply the code's standards to all users or establish age with appropriate certainty. Data minimisation and storage limitation apply to the age check itself.
- **Online Safety Act 2023 and Ofcom.** Ofcom's "highly effective age assurance" criteria (technically accurate, robust, reliable, fair) apply where a service must prevent children from encountering certain categories of content. Ofcom and the ICO state in their joint position that self-declaration alone is not sufficient where highly effective age assurance is required. Whether the platform's community features bring it into scope of those duties, and which ones, needs a scoping assessment. This specification does not assume they do.
- **Parental consent for under-13s (UK GDPR Art. 8)** is a separate matter from age assurance and is not changed here.

## 3. The five age signals
| Signal | What it proves | Strength for a safeguarding boundary | Main weakness |
|---|---|---|---|
| Self-declared date of birth | Only what the person typed | Low | A child can enter an adult date; DOB is write-once and then protected, which stops later edits but not a false first entry |
| Parental consent | A parent or carer agreed to a child using specific features | Does not establish age; establishes permission | Policy here is that consent must never open Wellness or Coach AI |
| Club membership classification (`is_junior`) | A club admin's label | Can prove youth when true; false proves nothing (column defaults to false) | Maintained by volunteers, inconsistent, absent for independent players |
| Independently verified age | An authority or provider confirmed an age band | High | Cost, friction, data collection, provider assurance |
| Unknown or disputed | No reliable age, or conflicting signals | Treated as not eligible | Adults wrongly excluded until resolved |

## 4. Current rule (retained)
Eligible only when the date of birth is on file, is 18 or over, and no active club membership is marked junior. Unknown date of birth fails closed in the app and in the database policy. Nothing in this proposal weakens it.

## 5. Options
| Option | Description | Safeguarding effect | Privacy / minimisation | Friction | Cost | Notes |
|---|---|---|---|---|---|---|
| 0. Status quo | Self-declared DOB plus club flag, fail closed | Stops honest and accidental access; does not stop a child entering an adult DOB | Best (no new data) | None | None | Residual risk documented |
| 1. Consistency checks | Flag contradictions between DOB, club flag, parent-child links and school-year clues already held; send to review | Catches some false adult dates using data already held | No new collection | Low | Low (engineering) | Does not prove age; use for review queues, never auto-unblock |
| 2. Club or parent attestation | A club safeguarding lead or a linked parent confirms a member is an adult or a child | Improves coverage for club members | Stores an attestation, not a document | Medium (admin workload) | Low | Attestor identity and accountability need definition; not independent proof |
| 3. Estimation at the point of risk | Age estimation (for example facial estimation by a certified provider) only when a user tries to open a restricted feature | Strong for the two features | Biometric processing by a provider; image not retained if provider supports it | Medium | Per-check fee | Needs provider assessment, DPIA, accessibility and fairness review |
| 4. Document or identity-service check | Provider verifies an ID or bank or mobile-operator age signal | Highest | Most intrusive; sensitive data | High | Per-check fee | Not proportionate for a cricket development tool unless regulation requires |

## 6. Recommendation (for decision)
1. Keep Option 0 as the baseline now. It is correct, cheap and fail closed.
2. Add Option 1 as an internal review signal (no user-facing change, no new data) to surface likely false adult dates for a safeguarding lead.
3. Add a defined correction route (section 8) so a wrongly excluded adult can regain access, and a wrongly admitted minor can be locked.
4. Treat Option 3 as the escalation path only if the scoping assessment (section 2) or a risk review shows self-declaration is insufficient. Do not build it speculatively.
5. Do not collect identity documents.

## 7. Verification provider requirements (if Option 3 or 4 is ever approved)
UK GDPR processor contract; DPIA completed first; no retention of images or documents beyond the check; return only an age band (over 18 / not), not a birth date, name or document; independent accuracy evidence and published error rates by age and skin tone; accessibility and an alternative route for people who cannot use the method; UK or adequate-country processing; certification against a recognised age-assurance standard; clear failure modes (provider down means fail closed, not open); spend controls and no billing without owner approval.

## 8. Retention, appeals and correction
- Store the result as a minimal record: age band, method, date, expiry, who attested. No images, documents or provider tokens.
- Retain no longer than the record is needed (proposal: until the account is closed or the band changes; review annually).
- Appeals: a wrongly excluded adult can submit a correction request to a named safeguarding or support contact; a human reviews it; outcome recorded with reviewer and reason. Date of birth stays write-once for users; corrections are an audited administrative action, never silent.
- Disputed ages (conflicting signals) are treated as not eligible until resolved. A disputed result never unlocks a restricted feature automatically.
- Any account found to belong to a minor is locked from the restricted features at once; historical records are preserved, not deleted.

## 9. User experience
No change to onboarding in this work. If Option 1 or 2 is adopted, the user-visible surface is one calm line on the refused-feature page ("We cannot confirm your age. Ask support to review it.") and a correction form. No emojis, no accusation, UK English.

## 10. Open questions for the owner
1. Is the community or messaging surface in scope of Online Safety Act duties (scoping assessment)?
2. Who is the accountable safeguarding contact for corrections?
3. Should adults with no date of birth be prompted to add one (within the existing write-once rule) before the database policy is applied?
4. Appetite and budget for Option 3 if escalation is needed.

Sources: ICO, Age assurance for the Children's code (opinion, renewed 18 January 2024, under review after the Data (Use and Access) Act); Ofcom, Guidance on highly effective age assurance; Ofcom and ICO joint statement on age assurance.
