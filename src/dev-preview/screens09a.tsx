// Phase 09 stream a preview registry. Only this stream edits this file.
import type { Screen } from './screens';
import { CoachPreview, InsightsPreview, InboxPreview, AccountPreview, OnboardingPreview } from './phase09a';

export const SCREENS_09A: Screen[] = [
  { id: 'coach-ai-empty', priority: 1, title: 'Coach AI, new conversation', component: 'CoachView', state: 'empty', render: () => <CoachPreview state="empty" /> },
  { id: 'coach-ai-conversation', priority: 1, title: 'Coach AI, conversation', component: 'CoachView', state: 'populated', render: () => <CoachPreview state="conversation" /> },
  { id: 'coach-ai-thinking', priority: 2, title: 'Coach AI, awaiting reply', component: 'CoachView', state: 'loading', render: () => <CoachPreview state="thinking" /> },
  { id: 'coach-ai-unavailable', priority: 2, title: 'Coach AI, unavailable notice', component: 'CoachView', state: 'unavailable', render: () => <CoachPreview state="unavailable" /> },
  { id: 'coach-insights', priority: 2, title: 'Coaching observations', component: 'CoachingInsightsView', state: 'populated', render: () => <InsightsPreview state="populated" /> },
  { id: 'coach-insights-empty', priority: 3, title: 'Coaching observations, none yet', component: 'CoachingInsightsView', state: 'empty', render: () => <InsightsPreview state="empty" /> },
  { id: 'inbox', priority: 1, title: 'Inbox, notifications and messages', component: 'InboxView', state: 'populated', render: () => <InboxPreview state="populated" /> },
  { id: 'inbox-read', priority: 3, title: 'Inbox, all read', component: 'InboxView', state: 'all-read', render: () => <InboxPreview state="all-read" /> },
  { id: 'inbox-empty', priority: 2, title: 'Inbox, empty', component: 'InboxView', state: 'empty', render: () => <InboxPreview state="empty" /> },
  { id: 'account-details', priority: 1, title: 'Account details form', component: 'EditProfileView', state: 'populated', render: () => <AccountPreview /> },
  { id: 'onboarding', priority: 1, title: 'Onboarding setup', component: 'OnboardingFlow', state: 'populated', render: () => <OnboardingPreview /> },
];
