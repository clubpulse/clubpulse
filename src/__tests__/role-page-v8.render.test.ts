import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

jest.mock('next/link', () => ({ __esModule: true, default: ({ href, children, ...r }: { href: string; children: unknown }) => createElement('a', { href, ...r }, children as never) }));
jest.mock('@/components/roles/RememberRole', () => ({ RememberRole: () => null }));
jest.mock('@/components/roles/AddPlayerSide', () => ({ AddPlayerSide: () => createElement('div', { 'data-add-player': true }) }));
jest.mock('@/components/app/AppIcon', () => ({ AppIcon: () => null }));

import { RolePageViewV8 } from '@/components/roles/RolePageViewV8';
import { ROLE_PAGES } from '@/lib/nav/role-pages';

const data = {
  stats: [{ label: 'Players', hint: 'On your roster', value: 14 }, { label: 'Next session', hint: 'Indoor nets', text: 'Tue 18:00' }],
  next: null,
  nothingNext: { title: 'Nothing booked', detail: 'Add a session', href: '/coach/sessions', cta: 'Open my sessions' },
  listTitle: 'Clips waiting', rows: [], empty: 'No clips waiting.', action: { label: 'Open my sessions', href: '/coach/sessions' },
};

describe('RolePageViewV8', () => {
  it('keeps the action, stats, empty list and the nothing-next fallback', () => {
    const html = renderToStaticMarkup(createElement(RolePageViewV8, { page: ROLE_PAGES.coach, pages: [ROLE_PAGES.coach], name: 'Sam', data, tools: [] }));
    expect(html).toContain('href="/coach/sessions"');
    expect(html).toContain('Tue 18:00');
    expect(html).toContain('No clips waiting.');
    expect(html).toContain('Nothing booked');
  });
  it('offers the player side to an admin who has none, and not otherwise', () => {
    const admin = (pages: typeof ROLE_PAGES.admin[]) => renderToStaticMarkup(createElement(RolePageViewV8, { page: ROLE_PAGES.admin, pages, name: 'Sam', data, tools: [] }));
    expect(admin([ROLE_PAGES.admin])).toContain('data-add-player');
    expect(admin([ROLE_PAGES.admin, ROLE_PAGES.player])).not.toContain('data-add-player');
  });
});
