# Layout audit (CR-H)

Tool: `scripts/creative-review/audit-layout.mjs <baseUrl> [--routes=] [--widths=] [--motion] [--frames=dir] [--json=file]`.
Real Chrome via Playwright, local dev server, synthetic fixtures. Every route is scrolled first so lazy images load.

Checks: text overlap, clipping by an ancestor, text outside the viewport, tight line height on headings, images not loaded,
horizontal scroll, rendered text under 10.9px (SVG text scaled through its CTM), and product-frame crops.
Visually hidden text and fixed-position elements are skipped.

Routes (27): /, four pillars, three roles, /pricing, /pricing?tab=clubs, /scores, safeguarding, upload consent, FAQ, About,
Our story, Contact, Support, Get started, sign-in, sign-up, privacy, terms, refunds, scratch-card rules, 404, /analyse.

## Defects found and fixed

| Page | Width | Issue | Fix | Status |
|---|---|---|---|---|
| Analysis | 1440, 390 | Ball-tracking heading ran to four lines and touched the next label | Heading size `h2`, `h2` line-height 1.04 | Fixed |
| Analysis | 1440 | Ball-tracking capture left an empty left area and clipped the bounce chip | Crop `[0.4, 0.105, 0.37, 0.635]`, max width 560px | Fixed |
| Analysis | 1440 | Pitch map "Batter" label overlapped its subtitle | Chart viewBox 300x560, labels moved | Fixed |
| Analysis | 1440 | Wagon wheel Leg side and Off side labels clipped; ball numbers overlapped circles | Labels moved inside the ring, two-line subtitle, ball positions adjusted | Fixed |
| Analysis | 390 | Filming plan labels 10.3px and 9.6px | Label sizes 16 to 17 | Fixed |
| Wellness | 390 | Trend chart axis numbers 8.9px | Axis size 18 | Fixed |
| Home | 390 | Delivery map and shot map labels 10.8px; "STRAIGHT" clipped at the top | Label sizes 16 to 17, top label lowered | Fixed |
| Players, home | 390 | Photograph brief text overflowed the slate, tag 10px | Slate is in flow so the frame grows; tag 11px | Fixed |
| Home | 320 | "Greatness starts here." 14px wider than the viewport | Display size 68px below 360px | Fixed |
| Pricing | 320 | "Parents" tab outside the viewport | Tabs share the row width below 381px | Fixed |
| Audit script | all | False positives: sr-only captions, footer wordmark line height | Script rules corrected | Fixed |

## Final runs (reduced motion unless stated)

| Widths | Page runs | Findings |
|---|---|---|
| 1440 | 27 | 0 |
| 1920, 1024, 768 | 81 | 0 |
| 390 | 27 | 0 |
| 1440 and 390, normal motion, homepage opening skipped, seven key routes | 28 | 0 |
| 320 | 27 | 34 (see below) |

## Known exception at 320px

At 320px the only findings are SVG labels that scale with their figure: home delivery map and shot map 9.7 to 10.3px,
Analysis filming plan 8.9 to 9.4px, Wellness trend axis 9.3px. There is no horizontal scroll, overlap or clipping at 320px.
They are above 8.9px everywhere and 10.9px or more from 390px. Not changed: a larger label would crowd the figures.

## Limits

Chrome only. No Safari, Firefox, WebKit, device or screen-reader testing. Fixed regions were viewed at real size for the
Analysis ball-tracking band, the home delivery map at 390 and the Players photograph slate at 390; the other pages were
checked by the audit rather than by eye in this pass. The audit cannot judge composition.
