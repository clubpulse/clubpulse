/** About, Our Story and Get Started copy (Phase 3). Founder wording preserved where it describes the story; quotations removed pending confirmation. */
export const ABOUT = {
  metaTitle: 'About ShiftUp | Made by People Who Play on Saturdays',
  metaDescription: 'ShiftUp helps cricketers and clubs with analysis, learning, wellness and community, built by people who play club cricket.',
  hero: {
    eyebrow: 'About ShiftUp',
    title: 'Made by people who play on Saturdays.',
    lede: 'ShiftUp gives players four pillars to get better with: Analysis, Academy, Wellness and Community. Clubs, coaches and parents each have a place in it too.',
  },
  values: {
    title: 'What we believe',
    items: [
      { title: 'Cricket first', text: 'Before we build anything we ask one thing: does it make playing or running cricket easier? If not, it waits.' },
      { title: 'Small clubs first', text: 'We build for the club with 40 members and one person running the admin, not for the county academies that already have full-time staff.' },
      { title: 'Listening to clubs', text: 'What clubs tell us decides what we build next.' },
      { title: 'Actually useful', text: 'If a feature does not save someone some time, it does not ship.' },
      { title: 'Privacy by default', text: 'Your club’s data belongs to your club.' },
      { title: 'Plain pricing', text: 'Players, coaches and parents can start free. Paid memberships are billed month on month.' },
    ],
  },
  cta: { title: 'Want ShiftUp at your club?', text: 'Tell us how your club runs today and we will get back to you.', primary: 'Talk to us', secondary: 'Explore the pillars', secondaryHref: '/pillars/analysis' },
} as const;

export const STORY = {
  metaTitle: 'Our Story | ShiftUp',
  metaDescription: 'ShiftUp started with one club’s Saturdays. Read how match-day admin led to a cricket development platform.',
  hero: {
    eyebrow: 'Our story',
    title: 'It started with one club’s Saturdays.',
    lede: 'We set out to fix the admin at our own club. Along the way we noticed the players needed something too. That part became ShiftUp.',
  },
  blocks: [
    { title: 'The problem every club knows', paras: ['Availability lives in a spreadsheet, the squad in a WhatsApp thread, the scores in a scorebook and the subs in somebody’s bank account. Keeping all four going falls on one or two people.', 'We lived this every weekend. The admin was taking the fun out of it.'] },
    { title: 'Where ShiftUp came from', paras: ['The match-day admin became its own tool. ShiftUp is the part for players, and for the clubs that want to look after them.', 'Analysis came from noticing that players were already filming their net sessions, with nobody to say what to work on. Scores came from wanting to reward the people who turn up every week, not only the ones who score runs.'] },
    { title: 'From one club to many', paras: ['ShiftUp began as a tool for one club. Tea, banter and arguing about the batting order stay with the club.', 'Every player at the club should have a way to get better, whichever XI they play in.'] },
  ],
  founders: { title: 'The founders', text: 'ShiftUp is built by co-founders Harinarayanan J and Ishwar Suresh.' },
  cta: { title: 'Want ShiftUp at your club?', text: 'Tell us how your club runs today and we will get back to you.', primary: 'Talk to us' },
} as const;

export const START = {
  metaTitle: 'Get Started | ShiftUp',
  metaDescription: 'Choose how you want to use ShiftUp: as a player, coach, parent or club.',
  hero: { eyebrow: 'Get started', title: 'Choose where to begin.', lede: 'Pick the option that fits you. Players, coaches and parents can start free.' },
  routes: [
    { title: 'Players', text: 'Review your technique, build your skills and track your progress through the season.', cta: 'Start for free', href: '/auth/sign-up', more: '/roles/players' },
    { title: 'Coaches', text: 'Review player technique, give focused feedback and organise your coaching sessions.', cta: 'Get started as a coach', href: '/auth/sign-up', more: '/roles/coaches' },
    { title: 'Parents', text: 'Manage account approvals and follow your child’s cricket development.', cta: 'Get started as a parent', href: '/auth/sign-up', more: '/roles/parents' },
    { title: 'Clubs', text: 'Club plans are not yet available. Tell us about your club and we will be in touch.', cta: 'Register your club’s interest', href: '/contact', more: '/pricing?tab=clubs' },
  ],
  signIn: 'Already have an account?',
} as const;
