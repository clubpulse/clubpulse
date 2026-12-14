/** Where each design page lives on the live site. */
export const PAGE = {
  analysis: '/pillars/analysis',
  academy: '/pillars/academy',
  wellness: '/pillars/wellness',
  community: '/pillars/community',
  players: '/roles/players',
  coaches: '/roles/coaches',
  parents: '/roles/parents',
  scores: '/scores',
  safeguarding: '/safeguarding',
  pricing: '/pricing',
  faq: '/faq',
  signUp: '/auth/sign-up',
  signIn: '/auth/sign-in',
  home: '/',
} as const;
export const PHOTO = (n: string) => `/site/photos/${n}.webp`;
