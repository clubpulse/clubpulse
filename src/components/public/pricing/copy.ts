/** Pricing page copy (Phase 3). Prices are not written here: they come from src/lib/payments/plans.ts. */
export type Row = { label: string; cells: (string | boolean)[] };
export type RoleDef = {
  id: 'players' | 'coaches' | 'parents';
  label: string;
  role: 'player' | 'coach' | 'parent';
  freeName: string;
  freeText: string;
  intro: string;
  /** Features available on every membership for this role, traced to source. Never plan-gated. */
  shared: string[];
};

export const PRICING = {
  metaTitle: 'Memberships and Pricing | ShiftUp',
  metaDescription: 'Explore memberships for your role in cricket. Start free as a player, coach or parent.',
  hero: {
    eyebrow: 'Pricing',
    title: 'Find the right membership.',
    lede: 'Explore memberships for your role in cricket.',
  },
  roles: [
    {
      id: 'players', label: 'Players', role: 'player', freeName: 'Free',
      freeText: 'Start with the core tools at no cost.',
      intro: 'Player memberships.',
      shared: ['Film or upload a clip for analysis', 'Academy lessons and drills', 'Daily wellness check-in'],
    },
    {
      id: 'coaches', label: 'Coaches', role: 'coach', freeName: 'Coach Free',
      freeText: 'Set up your coach profile at no cost.',
      intro: 'Coach memberships.',
      shared: ['Coach profile and qualifications log', 'Players list and analyses for confirmed bookings', 'Written and voice notes on deliveries', 'Price sheets and bookings'],
    },
    {
      id: 'parents', label: 'Parents', role: 'parent', freeName: 'Free for every parent',
      freeText: 'Consent, approvals and Report a Concern are always free.',
      intro: 'Parent memberships.',
      shared: ['Link your child and manage consent', 'Approve or decline contact requests', 'Progress page with technique clips and marks', 'Report a concern'],
    },
  ] satisfies RoleDef[],
  confirming: {
    title: 'What paid memberships add',
    text: 'We are confirming exactly what each paid membership includes and will list it here. The features in the comparison below are available to every member.',
  },
  comparison: { caption: 'Features available on each membership', feature: 'Feature', included: 'Included', tbc: 'To be confirmed', paidRow: 'Additional paid-membership features' },
  billing: {
    eyebrow: 'Billing',
    title: 'How billing works.',
    points: [
      'Paid memberships are billed month on month.',
      'Individual memberships are paid through Square at checkout.',
      'You create your free account first, then continue to checkout.',
    ],
  },
  clubs: {
    eyebrow: 'Clubs',
    title: 'Club plans are coming.',
    text: 'Club plans are not yet available. They are planned to start from the price shown, with safeguarding tools and member management for club administrators.',
    from: 'Planned from',
    cta: 'Register your club’s interest',
    note: 'Registering interest does not start a subscription.',
  },
  help: { title: 'Questions about memberships?', text: 'Read the answers to common questions, or contact us.', faq: 'Read the FAQ', contact: 'Contact us' },
} as const;
