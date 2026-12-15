// The launch tab designs (shiftup-launch-tabs.pdf), checked against the app source.
import fs from 'fs';
import path from 'path';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');

describe('Home frame', () => {
  it('opens with the V6 header and the day\'s quote, and has no film button', () => {
    const s = read('components/RoleDashboard.tsx');
    expect(s).toMatch(/DailyQuote/);
    expect(s).toMatch(/<Header sub=\{dayPart\(\)\}/);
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
  it('opens from the star in the top bar and shows week, best, season and the points table', () => {
    expect(read('app/(tabs)/index.tsx')).toMatch(/router\.push\('\/launch-scores'\)/);
    expect(read('app/_layout.tsx')).toMatch(/name="launch-scores"/);
    const s = read('app/launch-scores.tsx');
    expect(s).toMatch(/THIS WEEK/); expect(s).toMatch(/Best week/); expect(s).toMatch(/Season/); expect(s).toMatch(/Personal best/); expect(s).toMatch(/What earns Scores/);
  });
});

describe('Coach, parent and community screens', () => {
  it('registers My students, Ask my coach, Net Challenges and Consent and safety', () => {
    const l = read('app/_layout.tsx');
    for (const n of ['my-students', 'coach-chat', 'net-challenges', 'parent-controls']) expect(l).toContain(`name="${n}"`);
  });
  it('links them from Home, keeps chat behind its flag, and keeps Net Challenges off a junior home', () => {
    const d = read('components/RoleDashboard.tsx');
    expect(d).toMatch(/\/my-students/); expect(d).toMatch(/\/parent-controls/);
    expect(d).toMatch(/role === 'player' && !isJunior \? \[\{ label: 'Net Challenges'/);
    expect(d).not.toMatch(/COMMUNITY_ENABLED && !isJunior/);
    expect(read('app/my-students.tsx')).toMatch(/COACH_CHAT_ENABLED/);
    expect(read('constants/features.ts')).toMatch(/COACH_CHAT_ENABLED = process\.env\.EXPO_PUBLIC_COACH_CHAT_ENABLED === 'true'/);
  });
  it('lets a parent read a chat but not write in it', () => {
    expect(read('app/coach-chat.tsx')).toMatch(/readOnly/);
  });
});

describe('Analysis fix, check-in and Ask my coach entry', () => {
  it('registers the screens and links them from the player Home', () => {
    const l = read('app/_layout.tsx'); const d = read('components/RoleDashboard.tsx');
    for (const n of ['clear-fix', 'checkin', 'ask-coach']) expect(l).toContain(`name="${n}"`);
    expect(d).toMatch(/\/clear-fix/); expect(d).toMatch(/\/checkin/); expect(d).toMatch(/COACH_CHAT_ENABLED \? \[\{ label: 'Ask my coach'/);
  });
  it('takes three taps for the check-in and saves neutral stress', () => {
    const c = read('app/checkin.tsx');
    expect(c).toMatch(/Three taps/); expect(c).toMatch(/stress: 3/);
  });
});

describe('3D replay and quiz', () => {
  it('registers both screens and links them from the player Home', () => {
    const l = read('app/_layout.tsx'); const d = read('components/RoleDashboard.tsx');
    expect(l).toContain('name="replay"'); expect(l).toContain('name="quiz"');
    expect(d).toMatch(/\/replay/); expect(d).toMatch(/\/quiz/);
  });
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
