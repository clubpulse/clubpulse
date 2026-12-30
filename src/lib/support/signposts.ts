// Essential support and safeguarding signposting. Pure data and one pure ordering function.
//
// This is deliberately NOT part of the personalised Wellness features. It holds no private records, needs no
// account, no parental consent and no sensitive Wellness access, and it is shown on the public /support page,
// on the locked-account screen and on the Wellness support page. Every number below is also shown by the
// public pages of the organisation that runs the service. Checked on 29 December 2026 against the pages named
// in `source`; check again before each release (docs/design-v7-clean/rc2/safeguarding/SUPPORT_SIGNPOSTING_VERIFICATION.md).

export type Signpost = {
  id: 'emergency' | 'childline' | 'nspcc' | 'samaritans' | 'shout' | 'nhs111' | 'club_welfare' | 'shiftup_lead';
  name: string;
  /** Who it is for, in plain words. */
  for: string;
  /** What to do. For a number, the exact text people see. */
  how: string;
  /** A `tel:` or `sms:` link, or a SHIFTUP page, when there is one. */
  href: string | null;
  note: string;
  /** The organisation's own page the details were checked against. */
  source: string | null;
};

export const SUPPORT_CHECKED_ON = '2026-12-29';

export const SIGNPOSTS: Signpost[] = [
  { id: 'emergency', name: 'Emergency', for: 'Anyone in danger now', how: 'Call 999', href: 'tel:999', note: 'If you or someone else is in danger now, call 999.', source: null },
  { id: 'childline', name: 'Childline', for: 'Children and young people', how: 'Call 0800 1111', href: 'tel:08001111', note: 'Free, open 24 hours a day, 7 days a week. You do not have to give your name.', source: 'https://www.childline.org.uk/get-support/contacting-childline/' },
  { id: 'nspcc', name: 'NSPCC helpline', for: 'Adults worried about a child', how: 'Call 0808 800 5000', href: 'tel:08088005000', note: 'Free, 10am to 4pm, Monday to Friday. For parents, carers and anyone with a worry about a child. Children and young people can call Childline instead.', source: 'https://www.nspcc.org.uk/about-us/our-services/nspcc-helpline/' },
  { id: 'samaritans', name: 'Samaritans', for: 'Anyone', how: 'Call 116 123', href: 'tel:116123', note: 'Free from any phone, day or night, every day of the year. A volunteer listens.', source: 'https://www.samaritans.org/how-we-can-help/contact-samaritan/' },
  { id: 'shout', name: 'Shout', for: 'Anyone in the UK who would rather text', how: 'Text SHOUT to 85258', href: 'sms:85258', note: 'Free text support, 24 hours a day, 7 days a week.', source: 'https://giveusashout.org/get-help/how-shout-works/' },
  { id: 'nhs111', name: 'NHS 111', for: 'Urgent medical help that is not an emergency', how: 'Call 111, or use 111 online or the NHS App', href: 'tel:111', note: 'Free, open 24 hours a day.', source: 'https://www.londonambulance.nhs.uk/our-services/urgent-care/when-to-use-111/' },
  { id: 'club_welfare', name: 'Your club welfare officer', for: 'Players and parents at a club', how: 'Name and contact from your club', href: null, note: 'A person at your club who looks after welfare. If you are not sure who it is, ask a coach or a committee member.', source: null },
  { id: 'shiftup_lead', name: 'SHIFTUP safeguarding lead', for: 'Anyone with a safeguarding concern about SHIFTUP', how: 'Contact SHIFTUP', href: '/contact', note: 'SHIFTUP looks after safeguarding for accounts that are not linked to a club.', source: null },
];

/** Pure. Under 13s see Childline and the club welfare officer first, then the rest in the usual order. */
export function orderedSignposts(age: number | null): Signpost[] {
  const [emergency, ...rest] = SIGNPOSTS;
  if (age === null || age >= 13) return [emergency, ...rest];
  const first = (p: Signpost) => (p.id === 'childline' || p.id === 'club_welfare' ? 0 : 1);
  return [emergency, ...[...rest].sort((a, b) => first(a) - first(b))];
}
