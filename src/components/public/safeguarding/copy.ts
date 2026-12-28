/** Safeguarding trust centre copy (Phase 3). Every claim is traced to enforcement in docs/design-v7/phase-3/SAFEGUARDING_SPECIFICATION.md. */
export const SAFEGUARDING = {
  metaTitle: 'Safeguarding in Junior and Adult Cricket | ShiftUp',
  metaDescription: 'Understand the account protections, consent requirements and privacy controls that apply to players, parents and coaches using ShiftUp.',
  hero: {
    eyebrow: 'Safeguarding',
    title: 'Safeguarding at every level of cricket.',
    lede: 'Understand the account protections, consent requirements and privacy controls that apply to players, parents and coaches using ShiftUp.',
    emergency: 'If a child is in immediate danger, call 999.',
  },
  sections: [
    { id: 'consent', icon: 'users', title: 'Junior accounts and consent', lines: [
      'Under-18 accounts need a parent or guardian’s approval.',
      'A club admin confirms each new link between a parent and a child.',
      'A parent can pause or withdraw consent, which stops the child’s account.',
    ] },
    { id: 'communication', icon: 'chat', title: 'Communication restrictions', lines: [
      'An adult can contact an under-18 player only when the child’s parent has approved that contact.',
      'Parents can end an approval at any time.',
      'Where coach messaging is available, it needs a booked session first, and a coach without a valid DBS check cannot message under-18 players.',
    ] },
    { id: 'dbs', icon: 'shield', title: 'Coaching and DBS requirements', lines: [
      'A coach needs a valid, in-date DBS check on record for full access.',
      'Without one, a coach has limited access: no under-18 students, and under-18 players appear by first name only.',
      'A coach can open a player’s analyses only once there is a confirmed or completed booking.',
    ] },
    { id: 'privacy', icon: 'lock', title: 'Privacy and personal information', lines: [
      'Uploaded clips are private by default.',
      'Before a clip is uploaded, the person uploading confirms they have the right consent.',
      'Your individual wellness check-ins and personal notes remain private. Junior players’ wellness responses are not shared with parents or coaches.',
      'A parent account shows technique clips and marks, not wellness responses.',
    ] },
    { id: 'community', icon: 'globe', title: 'Community eligibility', lines: [
      'Community is for adult players. It is not open to under-18s.',
      'Under-18s are kept out of adult spaces.',
    ] },
    { id: 'reporting', icon: 'list', title: 'Moderation and reporting', lines: [
      'Any signed-in member can report a concern, choosing a category such as welfare concern, bullying, discrimination, code of conduct or injury.',
      'A report goes to the safeguarding queue of the member’s club, where it is reviewed. If you are not linked to a club, you are shown ShiftUp’s safeguarding contacts instead.',
      'In Community, members can report posts and block other members.',
      'ShiftUp does not promise a response time for reports. If a child is in immediate danger, call 999. The NSPCC helpline is 0808 800 5000.',
    ] },
  ],
  policies: {
    title: 'Policies and support',
    intro: 'Where to read more or ask for help.',
    links: [
      { href: '/safeguarding/upload-consent', label: 'Upload consent', text: 'The confirmations made before a clip is uploaded.' },
      { href: '/privacy', label: 'Privacy policy', text: 'How personal information is used.' },
      { href: '/terms', label: 'Terms of use', text: 'The terms for using ShiftUp.' },
      { href: '/contact', label: 'Contact us', text: 'Ask a question about safeguarding.' },
      { href: '/faq', label: 'FAQ', text: 'Answers to common questions.' },
    ],
    disclaimer: 'These controls support safe use of ShiftUp. They do not replace the safeguarding policy of your club or governing body.',
  },
} as const;
