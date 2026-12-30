// One meaningful Ionicons icon per website page, shared by the tab landing lists, so no list shows a column of the same
// placeholder arrow. Pure data: tested in src/__tests__/expo.tabs-one-to-one.test.ts.
// Icon names are Ionicons glyph names. They are plain strings here so the web tests can import this file without React Native types;
// HubLanding narrows them to the Ionicons name type where they are drawn.
type Icon = string;

/** One meaningful icon per page, so no list ever shows a column of the same placeholder arrow. */
const PAGE_ICONS: Array<[string, Icon]> = [
  ['/analyse?tab=netlab', 'flask-outline'], ['/analyse', 'videocam-outline'], ['/coaching-history', 'time-outline'], ['/technique', 'pulse-outline'],
  ['/academy/play', 'trophy-outline'], ['/academy/plan', 'list-outline'], ['/academy/iq', 'bulb-outline'], ['/companion', 'sparkles-outline'], ['/academy', 'school-outline'],
  ['/wellness/skills', 'bulb-outline'], ['/wellness/routine', 'checkbox-outline'], ['/wellness/recovery', 'bed-outline'], ['/wellness/fitness', 'barbell-outline'], ['/wellness/support', 'heart-outline'], ['/wellness', 'happy-outline'],
  ['/parent/juniors', 'people-outline'], ['/parent/calendar', 'calendar-outline'], ['/parent/routine', 'checkbox-outline'], ['/parent/progress', 'trending-up-outline'], ['/parent/messages', 'chatbubbles-outline'],
  ['/parent/community', 'people-circle-outline'], ['/parent/safety', 'shield-checkmark-outline'],
  ['/admin/club/members', 'people-outline'], ['/admin/club/join', 'person-add-outline'], ['/admin/club/coaches', 'ribbon-outline'], ['/admin/club/safeguarding', 'shield-checkmark-outline'],
  ['/form-guide', 'analytics-outline'], ['/coaching', 'calendar-outline'], ['/small-group', 'people-outline'],
  ['/community/feed', 'newspaper-outline'], ['/community/near', 'location-outline'], ['/community/notifications', 'notifications-outline'], ['/community/clubs', 'business-outline'], ['/community/partnerships', 'ribbon-outline'], ['/community', 'people-circle-outline'],
  ['/dashboard', 'home-outline'], ['/development', 'trending-up-outline'],
];
export function iconForPage(path: string): Icon {
  const hit = PAGE_ICONS.find(([prefix]) => path === prefix || (!prefix.includes('?') && path.split('?')[0] === prefix));
  return hit ? hit[1] : 'document-text-outline';
}
