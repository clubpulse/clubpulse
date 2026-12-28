// The four cards for each role as they read with nothing to show yet. Home uses these when the server cannot send the
// real ones (for example the app is talking to a site that does not have /api/home/cards yet). Held word for word to the
// server's builders by src/__tests__/expo.home-parity.test.ts, so the wording cannot drift.

import type { HomeCard } from './homeCards';
import type { PageRole } from './rolePages';

const c = (key: string, title: string, headline: string, detail: string, href: string, cta: string, empty = false): HomeCard => ({ key, title, headline, detail, href, cta, empty });

export const DEFAULT_CARDS: Record<PageRole, HomeCard[]> = {
  player: [
    c('next', 'Next step', 'Film a clip', 'Get one clear thing to fix.', '/analyse', 'Start'),
    c('score', 'My score this week', 'Nothing yet', 'Do your daily Scores check-in or finish a lesson to start your week. It resets every Monday.', '/launch-scores', 'See my Scores', true),
    c('fix', 'Latest fix', 'No clip yet', 'Film a shot or a delivery to get your first fix.', '/analyse', 'Analyse my technique', true),
    c('checkin', 'Daily check-in', 'How are you today?', 'Sleep, mood and soreness, in one minute.', '/wellness', 'Check in'),
  ],
  coach: [
    c('session', 'Next session', 'No session booked', 'Offer a session and your players can book it.', '/coaching?tab=coach', 'Offer a session', true),
    c('clips', 'Clips waiting for review', 'None waiting', 'Students who still need to share a first clip show here.', '/analyse?reviews=1', 'Open Student Clips', true),
    c('messages', 'Student messages', 'Open Messages', 'Replies and requests from your students arrive in Messages.', '/community/notifications', 'Open Messages', true),
  ],
  parent: [
    c('children', 'My children', 'No child linked', 'Add your child (name and date of birth, up to 3) and they get an invite to set up.', '/parent/juniors/new', 'Add a child', true),
    c('week', "Child's week", 'Nothing yet', 'Score and drills appear once a child is linked.', '/parent/progress', 'See progress', true),
    c('alerts', 'Alerts', 'No alerts', 'Consent and account alerts show here.', '/parent/safety', 'Open consent settings', true),
    c('concern', 'Report a concern', 'Worried about something?', 'Tell the safeguarding lead. If a child is in immediate danger, call 999.', '/parent/concern', 'Report a concern'),
  ],
  admin: [
    c('progress', 'Club progress', 'No players yet', 'Invite your coaches and players to get started.', '/admin/club/members', 'Invite people', true),
    c('attention', 'Players needing attention', 'No one right now', 'No activity for 7 days. Low readiness and heavy workload join this list when that data exists.', '/admin/club/members', 'Open members', true),
    c('pending', 'Pending invites and consents', 'Nothing waiting', 'Parent links and coach approvals to look at. Under-18s are not active until a parent consents.', '/admin/club/members', 'Review', true),
    c('safeguarding', 'Safeguarding queue', 'Nothing open', 'The safeguarding lead reviews each one. Serious cases go to SHIFTUP and the county welfare officer.', '/admin/club/safeguarding', 'Open the queue', true),
  ],
};
