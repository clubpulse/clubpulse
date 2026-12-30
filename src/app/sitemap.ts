import type { MetadataRoute } from 'next';

const BASE = 'https://www.shiftup.club';

// Public marketing pages only.
const PATHS = [
  '', '/pricing', '/scores', '/safeguarding', '/support', '/faq',
  '/pillars/analysis', '/pillars/academy', '/pillars/wellness', '/pillars/community',
  '/roles/players', '/roles/coaches', '/roles/parents',
  '/about', '/our-story', '/contact', '/get-started',
  '/privacy', '/terms', '/refunds', '/scratch-card-rules',
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((p) => ({ url: `${BASE}${p}` }));
}
