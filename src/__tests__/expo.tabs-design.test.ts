// The launch tab designs (shiftup-launch-tabs.pdf), checked against the app source.
import fs from 'fs';
import path from 'path';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');

describe('Phone contrast on ivory', () => {
  it('uses a dark status bar, light-background logo dots, and ivory tab labels on navy', () => {
    expect(read('app/_layout.tsx')).toMatch(/StatusBar style="dark"/);
    expect(read('components/LogoLoader.tsx')).toMatch(/LOGO_DOTS_LIGHT/);
    expect(read('components/OpeningAnimation.tsx')).toMatch(/LOGO_DOTS_LIGHT/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/rgba\(245,244,239,0.82\)/);
    expect(read('app/(tabs)/_layout.tsx')).not.toMatch(/on \? ACTIVE : \(colors\.textMuted/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/home-outline/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/people-outline/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/heart-outline/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/school-outline/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/analytics-outline/);
    expect(read('app/(tabs)/_layout.tsx')).not.toMatch(/home: 'home'/);
    expect(read('app/(tabs)/_layout.tsx')).toMatch(/Animated\.spring/);
  });
});

describe('Home frame', () => {
  it('opens with the V6 header and the day\'s quote, and has no film button', () => {
    const s = read('components/RoleDashboard.tsx');
    expect(s).toMatch(/DailyQuote/);
    // Home has its own greeting bar, so it hides this title; the role screen keeps it
    expect(s).toMatch(/\{!hideHeader && <Header sub=\{dayPart\(\)\}/);
    expect(s).not.toMatch(/page\.action/);
    expect(s).not.toMatch(/Film & report/);
  });
  it('shows a Lime fix card, the Coach AI prompt, tiles, a Coming up line, and a child switcher for parents', () => {
    const s = read('components/RoleDashboard.tsx');
    expect(s).toMatch(/COMING UP/);
    expect(s).toMatch(/<LimeCard/);
    expect(s).toMatch(/Ask Coach AI about your last clip/);
    expect(s).toMatch(/<Tiles /);
    expect(s).toMatch(/role === 'parent' && kids\.length > 0/);
    expect(s).toMatch(/kids\.length < 3/);
  });
});

describe('Profile and Community for under-18s', () => {
  it('lists Umpire as Next update under Switch role', () => {
    const s = read('app/(tabs)/profile.tsx');
    expect(s).toMatch(/SWITCH ROLE/);
    expect(s).toMatch(/Umpire · Next update/);
  });
  it('shows juniors the Community tab as a locked share-with-parent screen', () => {
    const j = read('components/JuniorCommunity.tsx');
    expect(j).toMatch(/Senior Community/);
    expect(j).toMatch(/Share with your parent instead/);
    expect(j).toMatch(/Share with parent/);
    expect(read('components/PillarScreen.tsx')).toMatch(/lockedForJunior/);
  });
});

describe('Scores screen', () => {
  it('opens from the Scores pill in the top bar and shows wallet balance, week, best, season, redeem and the points table', () => {
    const bar = read('components/v6/TopBar.tsx');
    expect(bar).toMatch(/router\.push\('\/launch-scores'/);
    expect(bar).toMatch(/Scores/);
    expect(read('app/_layout.tsx')).toMatch(/name="launch-scores"/);
    const s = read('app/launch-scores.tsx');
    expect(s).toMatch(/READY TO SPEND/); expect(s).toMatch(/This week/); expect(s).toMatch(/Best week/); expect(s).toMatch(/Season/); expect(s).toMatch(/Personal best/); expect(s).toMatch(/What earns Scores/);
    expect(s).toMatch(/Redeem Scores/); expect(s).toMatch(/\/marketplace/); expect(s).toMatch(/star-outline/);
    expect(s).not.toMatch(/★/);
  });
});

describe('Coach, parent and community screens', () => {
  it('registers My students, Ask my coach, Net Challenges and Consent and safety', () => {
    const l = read('app/_layout.tsx');
    for (const n of ['my-students', 'coach-chat', 'net-challenges', 'parent-controls']) expect(l).toContain(`name="${n}"`);
  });
  it('links the coach, admin and parent shortcuts from their Home, and keeps Net Challenges in the Community tab', () => {
    const d = read('components/RoleDashboard.tsx');
    expect(d).toMatch(/\/my-students/); expect(d).toMatch(/\/parent-controls/);
    expect(read('lib/pillars.ts')).toMatch(/key: 'challenges', label: 'Net Challenges'/);
    expect(read('app/my-students.tsx')).toMatch(/COACH_CHAT_ENABLED/);
    expect(read('constants/features.ts')).toMatch(/COACH_CHAT_ENABLED = process\.env\.EXPO_PUBLIC_COACH_CHAT_ENABLED === 'true'/);
  });
  it('lets a parent read a chat but not write in it', () => {
    expect(read('app/coach-chat.tsx')).toMatch(/readOnly/);
  });
});

describe('Analysis fix, check-in, replay and quiz screens', () => {
  it('stay registered, but are no longer shortcuts on the player Home', () => {
    const l = read('app/_layout.tsx'); const d = read('components/RoleDashboard.tsx');
    for (const n of ['clear-fix', 'checkin', 'ask-coach', 'replay', 'quiz']) expect(l).toContain(`name="${n}"`);
    for (const gone of ['/clear-fix', '/checkin', '/replay', '/quiz', '/ask-coach', '/net-challenges', 'My progress', '3D replay', 'Quick quiz', 'Daily check-in', 'FIND A COACH']) expect(d).not.toContain(gone);
  });
  it('takes three taps for the check-in and saves neutral stress', () => {
    const c = read('app/checkin.tsx');
    expect(c).toMatch(/Three taps/); expect(c).toMatch(/stress: 3/);
  });
});

describe('The player Home is four calm blocks', () => {
  const d = read('components/RoleDashboard.tsx');
  it('is the quote, the Lime fix card, the Coach AI prompt and one row of Next step and This week', () => {
    expect(d).toMatch(/const HOME_ROW = \['next', 'score'\]/);
    expect(d).toMatch(/role === 'player' && card\.key === 'score' \? 'This week'/);
    expect(d).toMatch(/<LimeCard/); expect(d).toMatch(/<Prompt text="Ask Coach AI about your last clip"/);
  });
  it('has no Community or Find a coach row, no link list for a player, and no steps card', () => {
    expect(d).not.toMatch(/COMMUNITY'|DBS-verified coaches/);
    expect(d).not.toMatch(/role === 'player' \? \[\{ label/);
  });
  it('keeps the steps card in the Wellness tab, and never truncates a tile eyebrow', () => {
    expect(read('app/(tabs)/wellness/index.tsx')).toMatch(/steps=\{bridge\}/);
    expect(read('app/(tabs)/wellness/index.tsx')).toMatch(/<HubScreen\s+tab="wellness"/);
    expect(read('components/v6/Blocks.tsx')).not.toMatch(/s\.tileLabel[^\n]*numberOfLines/);
  });
  it('keeps the coach, parent and admin shortcuts and the parent child switcher', () => {
    expect(d).toMatch(/role === 'coach' \? \[\{ label: 'My students'/);
    expect(d).toMatch(/'Report a concern', screen: '\/report-concern'/);
    expect(d).toMatch(/role === 'admin' \? \[\{ label: 'Safeguarding queue'/);
    expect(d).toMatch(/role === 'parent' \? \[\{ label: 'Consent and safety'/);
    expect(d).toMatch(/role === 'parent' && kids\.length > 0/);
  });
});

describe('Where the removed Home shortcuts live now', () => {
  // Analysis and Academy render HubLanding, so that is where the tiles are
  const hub = read('components/v6/HubLanding.tsx');
  it('puts Latest fix in the player Analysis tab', () => {
    const analysis = hub.slice(hub.indexOf("case 'player:analysis'"), hub.indexOf("case 'player:academy'"));
    expect(analysis).toMatch(/LATEST FIX/);
    expect(analysis).toMatch(/Before and after/);
    expect(analysis).toMatch(/One fix at a time/);
    expect(analysis).toMatch(/screen: '\/clear-fix'/);
  });
  it('puts Ask my coach in the player Academy tab, behind its switch and never for a junior', () => {
    const academy = hub.slice(hub.indexOf("case 'player:academy'"), hub.indexOf("case 'player:wellness'"));
    expect(academy).toMatch(/COACH_CHAT_ENABLED && !junior/);
    expect(academy).toMatch(/ASK MY COACH/);
    expect(academy).toMatch(/screen: '\/ask-coach'/);
    expect(hub).toMatch(/extrasFor\(role, tab, go, isJunior\)/);
    expect(hub).toMatch(/import \{ COACH_CHAT_ENABLED \} from '..\/..\/constants\/features'/);
  });
  it('leaves replay, quiz and check-in without new links', () => {
    for (const route of ['/replay', '/quiz', '/checkin']) expect(hub).not.toContain(`'${route}'`);
  });
  it('does not add them to the old menu or pillar lists', () => {
    for (const f of ['lib/menu.ts', 'lib/pillars.ts']) expect(read(f)).not.toMatch(/clear-fix|ask-coach/);
  });
});

describe('Saving body points', () => {
  it('saves body points when a clip is analysed', () => {
    const a = fs.readFileSync(path.join(__dirname, '../components/analyse/AnalyseClient.tsx'), 'utf8');
    // both saves (one shot, a whole session) and the 3D hand-off go through replayExtra, which keeps the image points and the world points
    expect(a.match(/replayExtra\(recording, video\)/g)?.length).toBe(3);
    expect(a).toContain('sampleKeypoints(recording.frames)');
    expect(a).toContain('sampleWorld(recording.world');
  });
});

describe('Safeguarding reports and queue', () => {
  it('registers the screens and links them by role', () => {
    const l = read('app/_layout.tsx'); const d = read('components/RoleDashboard.tsx');
    expect(l).toContain('name="report-concern"'); expect(l).toContain('name="safeguarding-queue"');
    expect(d).toMatch(/role === 'admin' \? \[\{ label: 'Safeguarding queue'/); expect(d).toMatch(/'Report a concern', screen: '\/report-concern'/);
    expect(read('app/parent-controls.tsx')).toMatch(/\/report-concern/);
  });
});
