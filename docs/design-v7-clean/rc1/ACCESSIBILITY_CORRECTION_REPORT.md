# RC1 accessibility correction report

Stream RC1-A. Target: WCAG 2.2 AA. This report makes no compliance claim. It lists what was changed and what was re-checked.

## Corrections made (presentation and semantics only)

| Finding | Correction |
| --- | --- |
| Unnamed form fields in the CV editor (including three selects) | `Field` generates an id with `useId`, associates the label and passes the id to its child |
| Scrollable regions unreachable by keyboard | `role="region"`, accessible name and `tabIndex=0` on scores history, club dashboard tables, CV table, volunteer roster, DBS list, shift scheduler; coach thread log is focusable |
| Progress bar without a name (Academy theory) | `aria-label` and `aria-valuetext` added |
| Contrast, dark surfaces | Low-opacity white text raised to 0.70 to 0.72 in club dashboard, pitch map, Net Lab, ball track; Academy kicker colour `#0F766E` to `#0B5E57`; step numerals on `/safeguarding` and `/about`; inactive plan days on `/for-players` and inactive steps on `/features/ai-coach` (desktop highlight state) raised to 0.72 opacity |
| Text below 12 px | Raised to 12 px across the files listed in the commit (v6 homepage components, dev-preview and `PhoneMock` deliberately excluded) |
| Focus ring on light surfaces | Ivory-surface focus rule broadened to links, buttons, inputs, selects, textareas and summaries on feature pages |
| Invalid list markup | Gift cards loading row and Net Lab replay list items no longer carry invalid roles |
| Touch targets | Rewards tabs 44, community buttons and "Post options" 44, inbox "Mark all as read" 44 (shared button style), CV "Remove season" 44, sign-in and sign-up logo link 44, "Check in" change button 44, wellness "See Support" link 44, club colour pickers fixed at 44 wide, contact-form need checkboxes 24 |

## Re-check performed

axe-core 4.x in Chromium (system Chrome, Playwright) against a local production build, rules tagged wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, at 390 and 1280 pixel widths, on `/`, `/about`, `/safeguarding`, `/contact`, `/pricing`, `/for-players`, `/for-clubs`, `/features/scores`, `/features/ai-coach`, `/auth/sign-in`, `/auth/sign-up`, `/scores`: zero violations on the final build.

An intermediate run showed spurious violations that came from a stale server serving chunks from an earlier build; those were discarded after restarting the server on the fresh build.

## Not verified

- Authenticated screens (dashboard, wellness, community, rewards, CV editor, club dashboard): touch-target, focus and name fixes there are implemented and type-checked but were not re-audited in a browser, because no authenticated non-production environment was available to this stream.
- Public header links reported at 37 to 40 pixels high use `.su-nav-link` with `min-height: 44px` in the repository; the measured value was not reproduced and the homepage and v6 header were not edited.
- Coach-profile checkbox size (20 pixels) was not located.
- Firefox, WebKit, a physical phone, a simulator and a screen reader were not used. Colour contrast measured by axe cannot assess images, gradients or animation states.
- No visual approval is implied. Changes were small and keep the V7 identity.

## Unrelated test note

`src/__tests__/home.player-redesign.test.ts` currently expects juniors to have no Wellness tab. That expectation conflicts with the owner-approved Junior Wellness change being made by stream RC1-C, and needs reconciling there.
