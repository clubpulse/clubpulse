/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useRef, useState } from 'react';
import { A } from './A';
import { V6Nav } from './V6Nav';
import { V6Footer } from './V6Footer';
import { PAGE, PHOTO } from './paths';
import { renderHome } from './home.template';
import { initMotion } from './motion';
import './v6.css';

const C_ICONS = { home: 'M4 10.5L12 4l8 6.5V20h-5v-6h-6v6H4z', scan: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10', cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3.5 2.5 8.5 2.5 12 0v-5', pulse: 'M2 12h4l2.5-6 4 12 2.5-6H22', chat: 'M4 5h16v11H9l-5 4zM8 10h8M8 13h5', users: 'M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 19c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2M17 11a2.5 2.5 0 1 0 0-5M16.5 13.9c2.4.2 4 1.8 4.5 4.6', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-9.5', cal: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4', star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z', clip: 'M4 6h12v12H4zM16 10l4-2v8l-4-2' };

type Role = 'player' | 'coach' | 'parent';
const ROLE_HREF: Record<Role, string> = { player: PAGE.players, coach: PAGE.coaches, parent: PAGE.parents };
const ROLE_NAME: Record<Role, string> = { player: 'Players', coach: 'Coaches', parent: 'Parents' };

/** The phone showcase data: straight from the design (state-driven role and tab). */
function appVals(role: Role, cur: number, setState: (p: { appTab?: number; roleFade?: boolean; role?: Role }) => void, roleFade: boolean) {
  const I = { ...C_ICONS, shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-4.5' };
  const C = { lime: 'var(--su-lime)', amber: 'var(--su-pillar-analysis)', teal: 'var(--su-pillar-academy)', pink: 'var(--su-pillar-wellness)', blue: 'var(--su-pillar-community)', cream: 'var(--su-cream)', w72: 'rgba(255,255,255,.72)' };
  const blk = (type: string, o: any) => Object.assign({ isHeader: false, isTitle: false, isSub: false, isLime: false, isCard: false, isSplit: false, isPhoto: false, isTiles: false, isProgress: false, isRows: false, isBars: false, isBubbles: false, isCream: false, isButton: false, chip: '', traj: false }, { ['is' + type]: true }, o);
  const card = (label: string, text: string, color: string) => blk('Card', { label, text, color, bg: 'var(--su-surface-1)', border: 'transparent' });
  const segs = (n: number, col: string) => [1, 2, 3, 4, 5].map((i) => (i <= n ? col : 'rgba(255,255,255,.12)'));
  const row = (text: string, sub: string, color: string, tint: string, icon: string, opt?: any) => Object.assign({ text, sub, color, tint, icon, check: false, fill: 'transparent', tickO: 0, tag: '', bg: 'var(--su-surface-1)', border: 'transparent' }, opt || {});
  const done = { check: true, fill: C.teal, tickO: 1, bg: 'rgba(45,212,191,.1)', border: 'rgba(45,212,191,.45)' };
  const todo = { check: true };
  const R: Record<Role, any[]> = {
    player: [
      { label: 'Home', short: 'Home', color: C.lime, d: I.home, desc: 'Your technical focus, Coach AI and today\'s training in one view. Your Scores balance sits top right.', hud: [{ l: 'Scores', v: '1,250' }, { l: 'Sessions', v: '2' }],
        blocks: [blk('Header', { sub: 'Saturday', text: "Today's training", chip: '1,250' }), blk('Lime', { label: 'Technical focus', text: 'Keep your front arm up until you release the ball.' }), blk('Card', { label: 'Coach AI', text: 'Ask about your session', color: C.lime, bg: 'var(--su-surface-1)', border: 'rgba(198,255,26,.35)' }), blk('Split', { items: [{ label: 'Drills', text: '1 of 3 drills completed', color: C.teal }, { label: 'Readiness check-in', text: 'Not yet completed', color: C.pink }] })] },
      { label: 'Analysis', short: 'Analysis', color: C.amber, d: I.scan, desc: 'Film from a phone at the nets. Review your technique, the ball path and your main technical focus.', hud: [{ l: 'Example clip', v: 'Bowling' }, { l: 'Focus', v: 'Front arm' }],
        blocks: [blk('Title', { text: 'Analysis' }), blk('Photo', { src: PHOTO('06'), ratio: '17 / 10', traj: true }), card('Technical focus', 'Keep your front arm up until you release the ball.', C.amber), blk('Tiles', { items: [{ label: 'Front arm', text: 'Drops early' }, { label: 'Length', text: 'Good length' }, { label: 'Line', text: 'Off stump' }] }), blk('Button', { text: 'Film a session', color: C.lime })] },
      { label: 'Academy', short: 'Academy', color: C.teal, d: I.cap, desc: 'Short drill plans built around your technical focus. Tick off each drill as you complete it.', hud: [{ l: 'Drills completed', v: '1 of 3' }, { l: 'Next drill', v: 'Target cone' }],
        blocks: [blk('Title', { text: 'Academy' }), blk('Progress', { label: 'Front arm hold', text: '1 of 3 completed', pct: '33%', color: C.teal }), blk('Rows', { items: [row('Shadow bowling', '10 reps', C.teal, 'rgba(45,212,191,.16)', I.star, done), row('Target cone', '2 overs', C.teal, 'rgba(45,212,191,.16)', I.star, todo), row('Film and compare', '1 over', C.teal, 'rgba(45,212,191,.16)', I.clip, todo)] })] },
      { label: 'Wellness', short: 'Wellness', color: C.pink, d: I.pulse, desc: 'Rate your sleep, soreness and energy before you train.', hud: [{ l: 'Sleep', v: '4 / 5' }, { l: 'Soreness', v: '2 / 5' }],
        blocks: [blk('Title', { text: 'Check-in' }), blk('Sub', { text: 'How are you feeling before training?' }), blk('Bars', { color: C.pink, items: [{ label: 'Sleep', text: 'Good', segs: segs(4, C.pink) }, { label: 'Soreness', text: 'Mild', segs: segs(2, C.pink) }, { label: 'Energy', text: 'Okay', segs: segs(3, C.pink) }] }), blk('Button', { text: 'Save check-in', color: C.pink })] },
      { label: 'Coach AI', short: 'Coach', color: C.lime, d: I.chat, desc: 'Ask about your session in plain language and get pointed to a relevant drill. The conversation shown here is an illustration.', hud: [{ l: 'Conversation', v: 'Illustration' }, { l: 'Topic', v: 'Your session' }],
        blocks: [blk('Title', { text: 'Coach AI', chip: 'Illustration' }), blk('Photo', { src: PHOTO('16'), ratio: '2 / 1' }), blk('Bubbles', { q: 'What should I work on this week?', a: 'Start with your front arm. Try the three short Academy drills, then film one over at the nets to compare.' })] },
    ],
    coach: [
      { label: 'Squad home', short: 'Squad', color: C.lime, d: I.users, desc: 'See who has filmed, who needs a review and who is carrying a heavy load.', hud: [{ l: 'To review', v: '3 clips' }, { l: 'Squad', v: '14' }],
        blocks: [blk('Title', { text: 'Squad' }), blk('Sub', { text: 'Under 15s · Thursday nets' }), blk('Rows', { items: [row('Opening batter', 'New clip to review', C.amber, 'rgba(251,191,36,.16)', I.clip, { tag: 'Review' }), row('Seam bowler', '2 of 3 drills completed', C.teal, 'rgba(45,212,191,.16)', I.cap, { tag: 'On track' }), row('Spinner', 'Reported soreness in check-in', C.pink, 'rgba(244,114,182,.16)', I.pulse, { tag: 'Monitor' }), row('Wicketkeeper', 'New clip to review', C.amber, 'rgba(251,191,36,.16)', I.clip, { tag: 'Review' })] })] },
      { label: 'Clip review', short: 'Review', color: C.amber, d: I.scan, desc: 'Open a shared clip, review the ball path and send a coaching cue back to the player.', hud: [{ l: 'Clip length', v: '0:14' }, { l: 'Cue', v: 'Front arm' }],
        blocks: [blk('Title', { text: 'Clip review' }), blk('Photo', { src: PHOTO('02'), ratio: '17 / 10', traj: true }), card('Coaching cue', 'Keep your front arm up until the ball is released.', C.amber), blk('Button', { text: 'Send to player', color: C.lime })] },
      { label: 'Assign drills', short: 'Drills', color: C.teal, d: I.cap, desc: 'Choose short Academy drills that match your cue and assign them to a player.', hud: [{ l: 'Selected', v: '2 of 3' }, { l: 'For', v: 'Seam bowler' }],
        blocks: [blk('Title', { text: 'Assign drills' }), blk('Sub', { text: 'For: Seam bowler' }), blk('Rows', { items: [row('Front arm hold', '5 min', C.teal, 'rgba(45,212,191,.16)', I.star, done), row('Target cone', '2 overs', C.teal, 'rgba(45,212,191,.16)', I.star, done), row('Film and compare', '1 over', C.teal, 'rgba(45,212,191,.16)', I.clip, todo)] }), blk('Button', { text: 'Assign plan', color: C.teal })] },
      { label: 'Readiness', short: 'Ready', color: C.pink, d: I.pulse, desc: 'A squad view of check-in responses, to help you plan training workloads.', hud: [{ l: 'Checked in', v: '11 / 14' }, { l: 'High load', v: '2' }],
        blocks: [blk('Title', { text: 'Readiness' }), blk('Sub', { text: "From this week's check-ins" }), blk('Bars', { color: C.pink, items: [{ label: 'Seam bowler', text: 'High load', segs: segs(5, C.pink) }, { label: 'Spinner', text: 'Moderate', segs: segs(3, C.pink) }, { label: 'Opening batter', text: 'Fresh', segs: segs(1, C.pink) }] })] },
    ],
    parent: [
      { label: 'Junior overview', short: 'Overview', color: C.lime, d: I.home, desc: 'What your junior is working on this week, in plain language.', hud: [{ l: 'Sessions', v: '2' }, { l: 'Drills', v: '3 / 3' }],
        blocks: [blk('Title', { text: 'Junior account' }), blk('Lime', { label: 'This week', text: 'Working on keeping the front arm up until release.' }), blk('Split', { items: [{ label: 'Sessions', text: '2 filmed', color: C.amber }, { label: 'Drills', text: 'All completed', color: C.teal }] }), card('Community', 'Not available under 18', C.blue)] },
      { label: 'Safeguarding', short: 'Safety', color: C.cream, d: I.shield, desc: 'Approve your junior\'s account and manage their safeguarding controls.', hud: [{ l: 'Parent approval', v: 'Needed' }, { l: 'Community', v: 'Not available' }],
        blocks: [blk('Title', { text: 'Safeguarding' }), blk('Cream', { label: 'Parent controls', items: [{ text: 'Parent approval', sub: 'Needed for under-18 accounts', track: '#D0112B', knob: '19px' }, { text: 'Community access', sub: 'Not available under 18', track: 'rgba(10,16,36,.2)', knob: '3px' }] })] },
      { label: 'Session plan', short: 'Plan', color: C.teal, d: I.cal, desc: 'See the next session and the drills that go with it.', hud: [{ l: 'Next', v: 'Saturday' }, { l: 'Drills', v: '3' }],
        blocks: [blk('Title', { text: 'Session plan' }), card('Next session', 'Saturday nets · Front arm focus', C.teal), blk('Rows', { items: [row('Shadow bowling', '10 reps', C.teal, 'rgba(45,212,191,.16)', I.star), row('Target cone', '2 overs', C.teal, 'rgba(45,212,191,.16)', I.star), row('Film and compare', '1 over', C.teal, 'rgba(45,212,191,.16)', I.clip)] })] },
    ],
  };
  const T = R[role];
  const c = Math.min(cur, T.length - 1);
  const go = (i: number) => () => setState({ appTab: i });
  const setRole = (r: Role) => () => {
    if (r === role) return;
    setState({ roleFade: true });
    window.setTimeout(() => setState({ role: r, appTab: 0, roleFade: false }), 160);
  };
  return {
    isPlayer: role === 'player', roleHref: ROLE_HREF[role], roleLinkLabel: `Explore the ${ROLE_NAME[role]} page`, roleO: roleFade ? 0 : 1, roleT: roleFade ? 'translateY(8px)' : 'none',
    roles: ([['player', 'Player'], ['coach', 'Coach'], ['parent', 'Parent']] as Array<[Role, string]>).map(([k, label]) => ({ label, sel: String(k === role), go: setRole(k), bg: k === role ? 'var(--su-lime)' : 'transparent', fg: k === role ? 'var(--su-ink)' : 'rgba(255,255,255,.8)' })),
    appTabs: T.map((t, i) => { const on = i === c; return { n: '0' + (i + 1), label: t.label, color: t.color, desc: t.desc, hud: t.hud, sel: String(on), go: go(i), fg: on ? 'var(--su-white)' : C.w72, numFg: on ? t.color : C.w72, dotO: on ? 1 : 0, rows: on ? '1fr' : '0fr' }; }),
    screens: T.map((t, i) => { const on = i === c; return { blocks: t.blocks, o: on ? 1 : 0, t: on ? 'none' : (i < c ? 'translateY(-16px)' : 'translateY(16px)'), pe: on ? 'auto' : 'none', hidden: String(!on) }; }),
    phoneTabs: T.map((t, i) => ({ label: t.label, short: t.short, d: t.d, go: go(i), fg: i === c ? t.color : C.w72 })),
    phoneTabCount: String(T.length),
  };
}

const PILLAR = (href: string, title: string, color: string, n: string, alt: string, tagline: string, body: string, icon: string) => ({ href, title, adultTag: '', color, src: PHOTO(n), alt, tagline, body, icon });

export default function HomeV6() {
  const [st, setSt] = useState({ wide: true, mobile: false, fine: false, vw: 0, ready: false, role: 'player' as Role, appTab: 0, roleFade: false });
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => setSt((p) => ({ ...p, wide: window.innerWidth >= 1060, mobile: window.innerWidth <= 768, fine: window.matchMedia('(pointer:fine)').matches, vw: window.innerWidth, ready: true }));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Start the motion engine once the real viewport size has been applied (the design boots the same way).
  useEffect(() => {
    if (!st.ready) return;
    const root = rootRef.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    const m = initMotion(root);
    return () => m.destroy();
  }, [st.ready]);

  const set = (p: Partial<typeof st>) => setSt((s) => ({ ...s, ...p }));
  const s = st;
  const words = [] as string[]; void words;
  const loaderCols = [0, 1, 2, 3, 4].map((c) => ({ items: [0, 1, 2, 3, 4].map((r) => { const center = c === 0 && r === 2; return { center, plain: !center, word: (c + r) % 2 ? 'Greatness' : 'Grassroots' }; }) }));

  const vals: any = {
    wide: s.wide, narrow: !s.wide, mobile: s.mobile,
    col5: s.wide ? '1 / span 5' : '1 / -1', col7: s.wide ? '6 / span 7' : '1 / -1',
    redIndent: s.mobile ? '0px' : 'max(86px, 7.65625vw)', redMax: s.mobile ? 'none' : '52ch',
    heroPadTop: s.mobile ? '140px' : 'max(110px,12vh)',
    phoneZoom: s.vw && s.vw < 440 ? String(Math.max(0.7, (s.vw - 64) / 380).toFixed(3)) : '1',
    ...appVals(s.role, s.appTab, set as any, s.roleFade),
    notMobile: !s.mobile, heroH1Max: s.wide ? '9.5ch' : '12ch',
    pillW: s.mobile ? '100%' : 'auto', pillJustify: s.mobile ? 'space-between' : 'center',
    ctaCol: s.wide ? '8 / span 5' : '1 / -1', ctaJustify: s.wide ? 'flex-end' : 'flex-start',
    cardCols: s.mobile ? '1fr' : (s.wide ? 'repeat(3,minmax(0,1fr))' : 'repeat(2,minmax(0,1fr))'),
    heroPCol: s.wide ? '1 / span 5' : '1 / -1', heroCtaCol: s.wide ? '8 / span 5' : '1 / -1', heroCtaAlign: s.wide ? 'flex-end' : 'flex-start',
    loaderCols,
    steps: [
      { n: '01', title: 'Record', body: 'Film your batting or bowling using your phone.' },
      { n: '02', title: 'Analyse', body: 'Review your technique and identify areas for improvement.' },
      { n: '03', title: 'Practise', body: 'Work on targeted drills during your next training session.' },
      { n: '04', title: 'Review', body: 'Record another session and compare your progress.' },
    ],
    pillars: [
      PILLAR(PAGE.analysis, 'Analysis', 'var(--su-pillar-analysis)', '02', 'Bowler at release in a floodlit net', 'Understand your technique.', 'Review your batting, bowling and fielding through video analysis. Identify technical priorities and take them into your next training session.', 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10'),
      PILLAR(PAGE.academy, 'Academy', 'var(--su-pillar-academy)', '03', 'Cricket ball beside training cones', 'Develop your cricket skills.', 'Follow structured lessons and practical drills covering the fundamentals and technical demands of cricket.', 'M2 9l10-5 10 5-10 5zM6 11v5c3.5 2.5 8.5 2.5 12 0v-5'),
      PILLAR(PAGE.wellness, 'Wellness', 'var(--su-pillar-wellness)', '04', 'Player taping a bat handle', 'Prepare for training and competition.', 'Monitor your readiness, develop appropriate training habits and understand the importance of recovery and mental wellbeing.', 'M2 12h4l2.5-6 4 12 2.5-6H22'),
      PILLAR(PAGE.community, 'Community', 'var(--su-pillar-community)', '05', 'Players walking out at sunset with kit bags', 'Connect through cricket.', 'Share progress and connect with players at your club. Adults only for now: under-18s are not yet part of the Community.', 'M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 19c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2M17 11a2.5 2.5 0 1 0 0-5M16.5 13.9c2.4.2 4 1.8 4.5 4.6'),
    ],
    marquee: [0, 1].flatMap(() => [{ t: 'From Grassroots', c: 'var(--su-white)' }, { t: 'to Greatness', c: 'var(--su-lime)' }, { t: 'Starting with cricket', c: 'var(--su-cream)' }]),
    cards: [
      { n: '01', tag: 'Analysis', color: 'var(--su-pillar-analysis)', title: 'Cricket video analysis', body: 'Film a batting or bowling session on your phone and see your technique and ball path.', m: 'mAnalysis' },
      { n: '02', tag: 'Academy', color: 'var(--su-pillar-academy)', title: 'Targeted training drills', body: 'Short drill plans matched to your technical focus, with demonstrations to follow at nets or at home.', m: 'mAcademy', rows: [{ t: 'Shadow bowling', off: 0 }, { t: 'Target cone', off: 0 }, { t: 'Film and compare', off: 1 }] },
      { n: '03', tag: 'Wellness', color: 'var(--su-pillar-wellness)', title: 'Training readiness', body: 'Record sleep, soreness and energy before you train, so your workload stays sensible.', m: 'mWellness', bars: [{ l: 'Sleep', v: 'Good', w: '80%' }, { l: 'Soreness', v: 'Mild', w: '40%' }, { l: 'Energy', v: 'Okay', w: '60%' }] },
      { n: '04', tag: 'Community', color: 'var(--su-pillar-community)', title: 'Cricket connections', body: 'Share progress with other players at your club. Adults only for now.', m: 'mCommunity' },
      { n: '05', tag: 'Coach AI', color: 'var(--su-lime)', title: 'Coaching support', body: 'Coach AI answers questions about your session in plain language and points you to a relevant drill.', m: 'mCoach' },
      { n: '06', tag: 'Scores', color: 'var(--su-lime)', title: 'ShiftUp Scores', body: 'Earn Scores for training and check-ins, then redeem them. Players, coaches and parents each have their own tabs.', m: 'mScores' },
    ].map((c: any) => Object.assign({ mAnalysis: false, mAcademy: false, mWellness: false, mCommunity: false, mCoach: false, mScores: false, rows: [], bars: [] }, c, { [c.m]: true })),
    roadmap: [
      { top: '4%', status: 'Available today', color: 'var(--su-lime)', title: 'Analysis, Academy and Wellness', body: 'Cricket video analysis, targeted training drills and readiness check-ins.' },
      { top: '23%', status: 'Available today', color: 'var(--su-pillar-community)', title: 'Community for adults', body: 'A club feed for adult players on the web. It is not yet in the phone app.' },
      { top: '42%', status: 'In development', color: 'var(--su-pillar-analysis)', title: 'Net Lab', body: 'Pitch maps for deliveries in your net session.' },
      { top: '61%', status: 'Coming soon', color: 'var(--su-cream)', title: 'Club plans', body: 'For clubs and academies. Details and pricing to be confirmed.' },
      { top: '80%', status: 'Not yet available', color: 'var(--su-white)', title: 'Community for under-18s', body: 'Not open yet. Any future opening depends on parental verification and safeguarding approval.' },
    ],
  };

  const C = {
    A,
    SiteNav: (p: any) => <V6Nav {...p} />,
    // The falling-letters canvas exists only on desktop with a mouse: never created on phones or tablets.
    SiteFooter: (p: any) => <V6Footer {...p} physics={Boolean(p.physics) && st.ready && st.wide && st.fine} />,
  };
  return (
    <div ref={rootRef} className="v6">
      <noscript><style>{'#loader{display:none!important}'}</style></noscript>
      {renderHome(vals, C)}
    </div>
  );
}
