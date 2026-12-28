# Safeguarding specification

Route `/safeguarding`. Component `public/safeguarding/SafeguardingPage.tsx`. Trust-centre structure with anchor navigation and seven sections: Junior accounts and consent, Communication restrictions, Coaching and DBS requirements, Privacy and personal information, Community eligibility, Moderation and reporting, Policies and support.

## Wording rules applied
No absolute guarantees. Messaging: "Where coach messaging is available, it needs a booked session first" (`mayChat`; junior with limited-access coach blocked). Coaches: an in-date DBS gives full access, otherwise limited. Reporting: any member can report; reports from club members go to the club's safeguarding queue; otherwise SHIFTUP safeguarding contacts are shown. Incident categories and queue statuses match `lib/launch/rules.ts`. No response times promised and no "SHIFTUP Admin" routing claim (unverified). Community: reporting and blocking exist when Community is open; no future junior access promised.

Links: `/safeguarding/upload-consent`, `/privacy`, `/terms`, `/contact`, `/faq`.
