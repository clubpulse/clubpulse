// Phase 09 stream b preview registry. Only this stream edits this file.
import type { Screen } from './screens';
import { LaunchScoresPreview, HistoryPreview, RewardsPreview, PointsPreview, CoachingBrowsePreview, CoachProfilePreview, LoadingPreview } from './phase09b';

export const SCREENS_09B: Screen[] = [
  { id: 'scores-launch', priority: 1, title: 'Scores screen', component: 'LaunchScoresView', state: 'populated', render: () => <LaunchScoresPreview state="populated" /> },
  { id: 'scores-launch-empty', priority: 1, title: 'Scores screen, nothing earned yet', component: 'LaunchScoresView', state: 'empty', render: () => <LaunchScoresPreview state="empty" /> },
  { id: 'scores-launch-club-admin', priority: 2, title: 'Scores screen, club admin account', component: 'LaunchScoresView', state: 'unavailable', render: () => <LaunchScoresPreview state="club-admin" /> },
  { id: 'scores-history', priority: 1, title: 'Scores history', component: 'ScoresHistoryTable', state: 'populated', render: () => <HistoryPreview state="populated" /> },
  { id: 'scores-history-empty', priority: 1, title: 'Scores history, empty', component: 'ScoresHistoryTable', state: 'empty', render: () => <HistoryPreview state="empty" /> },
  { id: 'rewards-offers', priority: 1, title: 'Rewards, offers', component: 'RewardsTabs', state: 'populated', render: () => <RewardsPreview state="offers" /> },
  { id: 'rewards-offers-empty', priority: 2, title: 'Rewards, no offers', component: 'RewardsTabs', state: 'empty', render: () => <RewardsPreview state="offers-empty" /> },
  { id: 'rewards-gift', priority: 2, title: 'Rewards, gift cards', component: 'RewardsTabs', state: 'populated', render: () => <RewardsPreview state="gift" /> },
  { id: 'rewards-cashback-soon', priority: 2, title: 'Rewards, cashback not yet live', component: 'RewardsTabs', state: 'unavailable', render: () => <RewardsPreview state="cashback-soon" /> },
  { id: 'rewards-cashback-live', priority: 3, title: 'Rewards, cashback available', component: 'RewardsTabs', state: 'populated', render: () => <RewardsPreview state="cashback-live" /> },
  { id: 'rewards-redeemed', priority: 2, title: 'Rewards, redeemed', component: 'RewardsTabs', state: 'populated', render: () => <RewardsPreview state="redeemed" /> },
  { id: 'rewards-redeemed-empty', priority: 2, title: 'Rewards, nothing redeemed', component: 'RewardsTabs', state: 'empty', render: () => <RewardsPreview state="redeemed-empty" /> },
  { id: 'rewards-club-admin', priority: 3, title: 'Rewards, club admin account', component: 'RewardsTabs', state: 'unavailable', render: () => <RewardsPreview state="club-admin" /> },
  { id: 'points-table', priority: 1, title: 'Points table', component: 'PointsView', state: 'populated', render: () => <PointsPreview state="populated" /> },
  { id: 'points-table-empty', priority: 2, title: 'Points table, no adults', component: 'PointsView', state: 'empty', render: () => <PointsPreview state="empty" /> },
  { id: 'points-table-junior', priority: 2, title: 'Points table, junior account', component: 'PointsView', state: 'unavailable', render: () => <PointsPreview state="junior" /> },
  { id: 'points-table-error', priority: 2, title: 'Points table, could not load', component: 'PointsView', state: 'unavailable', render: () => <PointsPreview state="error" /> },
  { id: 'coaching-browse', priority: 1, title: 'Coaching sessions, browse', component: 'CoachingBrowseView', state: 'populated', render: () => <CoachingBrowsePreview state="populated" /> },
  { id: 'coaching-browse-filtered', priority: 2, title: 'Coaching sessions, filtered', component: 'CoachingBrowseView', state: 'populated', render: () => <CoachingBrowsePreview state="filtered" /> },
  { id: 'coaching-browse-empty', priority: 1, title: 'Coaching sessions, none listed', component: 'CoachingBrowseView', state: 'empty', render: () => <CoachingBrowsePreview state="empty" /> },
  { id: 'coaching-browse-no-club', priority: 2, title: 'Coaching sessions, not in a club', component: 'CoachingBrowseView', state: 'unavailable', render: () => <CoachingBrowsePreview state="no-club" /> },
  { id: 'coaching-browse-low-balance', priority: 2, title: 'Coaching sessions, not enough Scores', component: 'CoachingCard', state: 'populated', render: () => <CoachingBrowsePreview state="low-balance" /> },
  { id: 'coach-profile', priority: 1, title: 'Coach profile', component: 'CoachProfileView', state: 'populated', render: () => <CoachProfilePreview state="full" /> },
  { id: 'coach-profile-minimal', priority: 1, title: 'Coach profile, minimal record', component: 'CoachProfileView', state: 'empty', render: () => <CoachProfilePreview state="minimal" /> },
  { id: 'coach-profile-no-prices', priority: 2, title: 'Coach profile, no prices set', component: 'CoachProfileView', state: 'unavailable', render: () => <CoachProfilePreview state="no-prices" /> },
  { id: 'coach-profile-junior', priority: 2, title: 'Coach profile, junior viewer', component: 'BookCoach', state: 'unavailable', render: () => <CoachProfilePreview state="junior-viewer" /> },
  { id: 'p9b-loading', priority: 3, title: 'Scores and coaching, loading skeleton', component: 'AppRouteSkeleton', state: 'empty', render: () => <LoadingPreview /> },
];
