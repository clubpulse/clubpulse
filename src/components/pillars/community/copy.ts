/** Community page copy. Availability depends on runtime configuration that cannot be read from a public page, so wording is conservative. */
export const COMMUNITY = {
  metaTitle: 'Cricket Community | ShiftUp',
  metaDescription: 'Connect with others in cricket and share your development through ShiftUp’s adult web community.',
  hero: {
    eyebrow: 'Community',
    title: 'Connect through cricket.',
    lede: 'Share your cricket development and connect with others who are part of the game.',
    primary: 'Explore Community',
    photo: '/site/photos/01.webp',
    photoAlt: 'An empty floodlit cricket net at dusk, with stumps on the pitch and a ball in flight.',
  },
  shared: {
    eyebrow: 'The game',
    title: 'A shared love of the game.',
    text: 'Cricket is better with other people in it. Community is a place to talk about your game, your club and what you are working on.',
  },
  conversations: {
    eyebrow: 'Conversations',
    title: 'Cricket conversations and connections.',
    intro: 'Post an update, reply to others and keep up with people near you. You choose how far your feed reaches.',
    sample: 'Sample content, shown to explain the layout. These are not real posts or members.',
    composer: 'Share something about your cricket…',
    scopes: ['Your club', 'Nearby', 'Your league', 'Your county', 'Everyone'],
    posts: [
      { who: 'Sample member', text: 'Spent the week on getting my head still at the crease. Filmed a net session on Sunday.', replies: 2 },
      { who: 'Sample member', text: 'Does anyone have a spare net slot on Thursday evenings?', replies: 4 },
    ],
    safety: 'Posts are checked by moderation, and you can report or block anyone.',
  },
  place: {
    eyebrow: 'Find your place',
    title: 'Find your place in the game.',
    items: [
      { icon: 'pin', title: 'Clubs and people nearby', text: 'See who is playing around you.' },
      { icon: 'users', title: 'Looking for', text: 'Say whether you want a net partner, a club, a coach or teammates.' },
      { icon: 'trophy', title: 'Net Challenges', text: 'Take part in challenges and see where you rank.' },
    ],
  },
  who: {
    eyebrow: 'Eligibility',
    title: 'Who can use Community?',
    lines: [
      'Community is for adults aged 18 and over.',
      'It is available on the web. It is not part of the mobile app.',
      'Under-18s cannot currently use Community.',
    ],
    note: 'Availability depends on how ShiftUp is configured at the time. If Community is not open when you visit, you will see a short notice instead.',
    link: 'How we approach safeguarding',
  },
  cta: {
    title: 'Be part of the cricket community.',
    text: 'Create an account to find out whether Community is open to you.',
    button: 'Start for free',
  },
} as const;
