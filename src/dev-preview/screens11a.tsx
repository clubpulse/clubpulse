// Phase 11 stream A preview registry. Only that stream edits this file.
import type { Screen } from './screens';
import { KitPreview, JoinCodePreview, JoinMembersPreview, JoinViewPreview } from './phase11a';

export const SCREENS_11A: Screen[] = [
  { id: 'p11a-kit', priority: 1, title: 'Kit discounts', component: 'KitDiscountsView', state: 'populated', render: () => <KitPreview state="populated" /> },
  { id: 'p11a-kit-short', priority: 2, title: 'Kit discounts, short of Scores', component: 'KitDiscountsView', state: 'short', render: () => <KitPreview state="short" /> },
  { id: 'p11a-kit-empty', priority: 2, title: 'Kit discounts, empty', component: 'KitDiscountsView', state: 'empty', render: () => <KitPreview state="empty" /> },
  { id: 'p11a-join-code', priority: 1, title: 'Join code card', component: 'CodeCard', state: 'with-code', render: () => <JoinCodePreview hasCode /> },
  { id: 'p11a-join-nocode', priority: 2, title: 'Join code card, no code', component: 'CodeCard', state: 'no-code', render: () => <JoinCodePreview hasCode={false} /> },
  { id: 'p11a-join-members', priority: 1, title: 'Join manager members', component: 'MemberRow', state: 'pending-and-verified', render: () => <JoinMembersPreview /> },
  { id: 'p11a-join-view', priority: 1, title: 'Join view', component: 'JoinView', state: 'populated', render: () => <JoinViewPreview /> },
  { id: 'p11a-join-view-empty', priority: 2, title: 'Join view, nobody waiting', component: 'JoinView', state: 'empty', render: () => <JoinViewPreview empty /> },
];
