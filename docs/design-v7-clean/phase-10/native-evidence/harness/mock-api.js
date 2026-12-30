// Scratch RN-web preview mock. SYNTHETIC fixtures only. Serves the ShiftUp API paths the Expo app calls, picking the role from the bearer token
// (tok-player, tok-coach, tok-parent, tok-admin). Unknown paths answer {} so screens show their empty state. Not part of the repository.
const http = require('http');
const iso = (d) => new Date(Date.now() - d * 864e5).toISOString();
const role = (r) => ({ roles: [{ role: r, status: 'approved', granted_at: iso(90) }], club: r === 'club_admin' ? { id: 'c1', name: 'Preview Club', subscription_tier: 'club', member_count: 64 } : null, juniors: r === 'parent' ? [
  { id: 'l1', junior_id: 'j1', full_name: 'Junior One', date_of_birth: '2012-04-02', age_group: 'U14', consent_given: true, consent_date: iso(30), link_status: 'approved' },
  { id: 'l2', junior_id: 'j2', full_name: 'Junior Two', date_of_birth: '2015-09-11', age_group: 'U11', consent_given: false, consent_date: null, link_status: 'pending' }] : [], approvalQueue: r === 'club_admin' ? [{ id: 'a1', type: 'join_club', requester_name: 'Member One', requester_id: 'u9', details: 'Wants to join as a player', status: 'pending', created_at: iso(1) }] : [], junior: false });
const cards = {
  player: [
    { key: 'next', title: 'Next step', headline: 'Upload a batting clip', detail: 'Your last clip was nine days ago.', href: '/analyse', cta: 'Open Analysis', empty: false },
    { key: 'score', title: 'My score this week', headline: '40 Scores', detail: 'From a check-in and one lesson.', href: '/launch-scores', cta: 'See Scores', empty: false },
    { key: 'fix', title: 'Latest fix', headline: 'Head position at contact', detail: 'Saved on the last analysis.', href: '/coaching-history', cta: 'Open progress', empty: false },
    { key: 'checkin', title: 'Daily check-in', headline: 'Not done today', detail: 'Takes under a minute.', href: '/wellness', cta: 'Check in', empty: false }],
  coach: [
    { key: 'session', title: 'Next session', headline: 'Nothing booked', detail: 'Bookings appear here.', href: '/coaching?tab=coach', cta: 'Open coaching', empty: true },
    { key: 'clips', title: 'Clips waiting for review', headline: '3 clips', detail: 'From players you coach.', href: '/analyse?reviews=1', cta: 'Review clips', empty: false },
    { key: 'well', title: 'Wellness alerts', headline: 'None', detail: 'No alerts this week.', href: '/wellness', cta: '', empty: true },
    { key: 'msg', title: 'Student messages', headline: 'None', detail: 'Messages appear here.', href: '/community/notifications', cta: '', empty: true }],
  parent: [
    { key: 'kids', title: 'My children', headline: '2 linked', detail: 'One consent outstanding.', href: '/parent/juniors', cta: 'Open My Juniors', empty: false },
    { key: 'week', title: "Child's week", headline: 'Nothing new', detail: 'Progress appears here.', href: '/parent/progress', cta: 'Open', empty: true },
    { key: 'alerts', title: 'Alerts', headline: 'None', detail: 'No alerts.', href: '/parent/safety', cta: '', empty: true },
    { key: 'concern', title: 'Report a concern', headline: 'Tell us', detail: 'Reports go to the safeguarding team.', href: '/parent/concern', cta: 'Report a concern', empty: false }],
  admin: [
    { key: 'club', title: 'Club progress', headline: '64 members', detail: 'Eleven active this week.', href: '/admin/club/members', cta: 'Open members', empty: false },
    { key: 'attn', title: 'Players needing attention', headline: '2 players', detail: 'No analysis in 30 days.', href: '/admin/club/members', cta: 'Review', empty: false },
    { key: 'inv', title: 'Pending invites and consents', headline: '1 waiting', detail: 'One join request.', href: '/admin/club/members', cta: 'Review', empty: false },
    { key: 'sg', title: 'Safeguarding queue', headline: 'Empty', detail: 'Nothing waiting.', href: '/admin/club/safeguarding', cta: '', empty: true }],
};
const who = (t) => (t.includes('coach') ? 'coach' : t.includes('parent') ? 'parent' : t.includes('admin') ? 'club_admin' : 'player');
const pageRole = (r) => (r === 'club_admin' ? 'admin' : r);
const body = (path, tok, q) => {
  const r = who(tok);
  if (path === '/api/profile/roles') return role(r);
  if (path === '/api/home/cards') { const rr = q.get('role') || pageRole(r); return { role: rr, cards: cards[rr] || [], children: [] }; }
  if (path === '/api/profile') return { profile: { id: 'u1', full_name: 'Preview Person', email: 'preview@example.invalid', date_of_birth: '1998-06-01' }, wallet: { balance: 1240, lifetime: 3310 }, hasDateOfBirth: true };
  if (path === '/api/home/scores') return { weekly: 120, best: 260, season: 1840, isPersonalBest: false, weeklyMax: 300, resets: 'Monday', balance: 1240, canEarn: true,
    table: [{ key: 'checkin', label: 'Daily check-in', points: 10 }, { key: 'lesson', label: 'Finish a lesson', points: 30 }, { key: 'post', label: 'Feed post', points: 20 }],
    earn: [{ key: 'checkin', label: 'Daily check-in', points: 10 }, { key: 'lesson', label: 'Finish a lesson', points: 30 }] };
  if (path === '/api/badges') return { earned: 2, total: 4, badges: [
    { key: 'b1', group: 'technique', icon: 'video', title: 'First clip', how: 'Save one analysis', progress: 1, target: 1, earned: true, share: null },
    { key: 'b2', group: 'technique', icon: 'video', title: 'Five clips', how: 'Save five analyses', progress: 3, target: 5, earned: false, share: null },
    { key: 'b3', group: 'wellness', icon: 'heart', title: 'Seven check-ins', how: 'Check in seven days', progress: 7, target: 7, earned: true, share: null },
    { key: 'b4', group: 'academy', icon: 'book', title: 'First track', how: 'Finish a track', progress: 0, target: 1, earned: false, share: null }] };
  if (path === '/api/account/lock') return { locked: false };
  if (path === '/api/coach/students' || path === '/api/analysis/player-progress') return { players: [{ id: 's1', name: 'Student One', sessions: 4 }, { id: 's2', name: 'Student Two', sessions: 1 }], students: [] };
  if (path === '/api/community/notifications') return { notifications: [], items: [], unread: 0 };
  if (path.startsWith('/rest/v1/performances') || path.startsWith('/rest/v1/steps_log')) return [];
  if (path.startsWith('/rest/v1/creds_wallet')) return { flexi_balance: 800, reward_balance: 440, lifetime_earned: 3310 };
  if (path.startsWith('/api/')) return {};
  return {};
};
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
const handler = (q, r) => {
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
  const url = new URL(q.url, 'http://x'); const tok = (q.headers.authorization || '').replace('Bearer ', '');
  if (url.pathname.startsWith('/auth/v1/user')) { r.writeHead(200, cors); return r.end(JSON.stringify({ id: 'u1', aud: 'authenticated', email: 'preview@example.invalid', app_metadata: {}, user_metadata: { full_name: 'Preview Person' }, created_at: iso(200) })); }
  if (url.pathname.startsWith('/auth/')) { r.writeHead(400, cors); return r.end('{"error":"preview"}'); }
  r.writeHead(200, cors); r.end(JSON.stringify(body(url.pathname, tok, url.searchParams)));
};
http.createServer(handler).listen(3999, '127.0.0.1');
http.createServer(handler).listen(54321, '127.0.0.1');
