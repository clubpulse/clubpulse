# Support signposting verification (RC2-B, brief section 13)

Status: **Implemented and verified by unit tests; contact details checked against official pages on 29 December 2026. Not verified in a browser, on a phone, with a screen reader, or in an authenticated session.**

## What changed

Essential support is separated from personalised Wellness. It needs no consent, no age, no unlocked account and no Wellness access, and it reads no private record.

| Surface | Before (RC1) | Now |
|---|---|---|
| `/support` (new, public) | did not exist | Signed-out visitors can read it. No auth, no database read. In the sitemap. Not in the proxy's protected list |
| Locked-account screen (`LockedAccount`) | 999 line and safeguarding lead names only | Adds the full signpost list inline, so a junior waiting for a parent, or one whose consent was withdrawn, still sees it |
| `/wellness/support` | Refused without consent | Policy table marks `support` as `essential`; the decision returns allowed for every junior state |
| Wellness refusal notice | No way forward | Adds "Support is always open to you" with a link to `/support` |

One list of contacts: `src/lib/support/signposts.ts`. The public page, the locked screen and the Wellness page all render it through `SupportSignposts`. Under 13s see Childline and the club welfare officer first. Emergency (999) is always first.

## Verified contact details

Checked 29 December 2026 by reading each organisation's own page. Recheck before each release. No helpline was invented; every entry matches either the organisation's page or a number already in the repository.

| Service | Detail shown | Official page used | Result |
|---|---|---|---|
| Emergency | 999 | none needed | Standard |
| Childline | 0800 1111, 24 hours, free, children and young people | https://www.childline.org.uk/get-support/contacting-childline/ | Confirmed. Page gives no age range, so the copy says "children and young people", not "under 19" |
| NSPCC helpline | 0808 800 5000, 10am to 4pm Monday to Friday, for adults worried about a child | https://www.nspcc.org.uk/about-us/our-services/nspcc-helpline/ | Confirmed. Page says children should call Childline instead, and the copy says so. Already used on the parent pages |
| Samaritans | 116 123, free, day or night | https://www.samaritans.org/how-we-can-help/contact-samaritan/ | Confirmed |
| Shout | Text SHOUT to 85258, free, 24/7, anyone in the UK | https://giveusashout.org/get-help/how-shout-works/ | Confirmed. The earlier copy said "any age"; the page gives no age, so it now says "anyone in the UK" |
| NHS 111 | Call 111, online or NHS App, 24 hours, free | https://www.londonambulance.nhs.uk/our-services/urgent-care/when-to-use-111/ (an NHS trust page; nhs.uk itself was not fetchable here) | Confirmed from the trust page. Owner to confirm against 111.nhs.uk |
| Club welfare officer | Name from the club | none | Not a number, so nothing to verify |
| SHIFTUP safeguarding lead | Link to `/contact` | none | Names stay on the locked screen where they already were |

## Known gaps

1. `expo/app/warmup/support.tsx` (native, static) keeps its own list: Childline "For anyone under 19", Samaritans, Shout. It was not changed. The "under 19" wording is not on the Childline page we fetched. Recommend aligning it to the shared list in the next native build (changes native code, so not done in this RC).
2. The website's wellness content file (`src/content/v1/wellness.json`) still carries its own support rows. They are now unused by the page but still describe Shout as "any age". Generated from `content/academy-wellness-v1.md`; left alone.
3. A phone-app web view of `/wellness/support` sits inside the signed-in shell. When the account is locked the shell shows the locked screen, which now carries the same list.
4. Not tested with a screen reader. Links use `tel:` and `sms:`; whether they open the dialler depends on the device.

## Tests

`src/__tests__/rc2.support-signposting.test.ts`: support allowed for no consent, withdrawn consent, under 13, unknown age and adult; other features still closed; public page has no auth or database import; locked screen includes the list; numbers and copy; ordering for under 13s.
