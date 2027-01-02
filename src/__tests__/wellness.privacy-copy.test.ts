/** @jest-environment jsdom */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  ADULT_CHECKIN_NOTICE,
  ADULT_RECOVERY_NOTICE,
  ADULT_TREND_EMPTY,
  JUNIOR_CHECKIN_NOTICE,
  JUNIOR_RECOVERY_NOTICE,
  JUNIOR_TREND_EMPTY,
  PARENT_PROGRESS_NOTE,
  PARENT_ROUTINE_NOTE,
  PARENT_TECHNIQUE_SUMMARY_NOTE,
  PUBLIC_CHECKIN_PRIVACY,
  SQUAD_JUNIOR_WELLNESS_NOTE,
} from '@/lib/wellness/privacy-copy';
import { parentReport, squadReport } from '@/lib/reports/builders';
import { reportPlainText } from '@/lib/reports/model';
import { FIXTURE_CLIPS, FIXTURE_SQUAD } from '@/lib/reports/fixtures';
import { wellnessReport } from '@/lib/reports/wellness';
import { FIXTURE_WELLNESS_JUNIOR } from '@/lib/reports/fixtures';
import { wellnessReportAccess } from '@/lib/reports/access';
jest.mock('next/link', () => ({ __esModule: true, default: ({ href, children, ...rest }: { href: string; children: unknown }) => createElement('a', { href, ...rest }, children as never) }));
jest.mock('@/lib/actions/wellness', () => ({ saveReadiness: async () => ({ success: true }) }));

import { CheckIn } from '@/components/wellness/v1/CheckIn';
import { TrendChart } from '@/components/wellness/TrendChart';
import WellnessPillar from '@/components/public/pages/pillars/WellnessPillar';

const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const BANNED = [
  'Check-ins and mood stay private to your child',
  'Wellness check-ins and recovery stay private to your child',
  'Junior check-ins and mood stay private.',
  'Check-ins and mood stay private.',
  'Only you can see your answers.',
  'Three taps. Private to you.',
  'Only you can see it.',
];

describe('junior wellness privacy wording', () => {
  it('tells a junior, before saving, that a verified parent or guardian can download a summary', () => {
    expect(JUNIOR_CHECKIN_NOTICE).toMatch(/Before you save/);
    expect(JUNIOR_CHECKIN_NOTICE).toMatch(/verified parent or guardian can download a summary/);
    expect(JUNIOR_CHECKIN_NOTICE).toMatch(/sleep, mood, soreness and stress/);
    expect(JUNIOR_CHECKIN_NOTICE).toMatch(/notes are never printed/i);
    expect(JUNIOR_RECOVERY_NOTICE).toMatch(/Before you save/);
    expect(JUNIOR_RECOVERY_NOTICE).toMatch(/verified parent or guardian can download a summary/);
    expect(JUNIOR_RECOVERY_NOTICE).toMatch(/recovery days and soreness/);
    expect(JUNIOR_TREND_EMPTY).toMatch(/verified parent or guardian can download a summary/);
  });

  it('keeps adult privacy, coach averages and unprinted notes', () => {
    expect(ADULT_CHECKIN_NOTICE).toMatch(/private to you/);
    expect(ADULT_CHECKIN_NOTICE).toMatch(/weekly averages if you choose to share/);
    expect(ADULT_CHECKIN_NOTICE).toMatch(/notes are never printed/i);
    expect(ADULT_RECOVERY_NOTICE).toMatch(/Only you can see this log/);
    expect(ADULT_TREND_EMPTY).toMatch(/private to you/);
    expect(PUBLIC_CHECKIN_PRIVACY).toMatch(/share weekly averages with senior club coaches/);
    expect(PUBLIC_CHECKIN_PRIVACY).toMatch(/Notes are never printed/);
  });

  it('tells parents the truth about the Wellness summary', () => {
    expect(PARENT_ROUTINE_NOTE).toMatch(/download a Wellness summary/);
    expect(PARENT_ROUTINE_NOTE).not.toMatch(/stay private to your child/);
    expect(PARENT_PROGRESS_NOTE).toMatch(/does not show Wellness check-ins/);
    expect(PARENT_PROGRESS_NOTE).toMatch(/My Routine/);
    expect(PARENT_TECHNIQUE_SUMMARY_NOTE).toMatch(/does not include Wellness check-ins/);
    expect(SQUAD_JUNIOR_WELLNESS_NOTE).toMatch(/Coaches do not see junior check-ins/);
    expect(SQUAD_JUNIOR_WELLNESS_NOTE).toMatch(/verified parent or guardian can download a Wellness summary/);
  });

  it('puts the junior notice on the website check-in and trend, before save', () => {
    const checkIn = read('src/components/wellness/v1/CheckIn.tsx');
    expect(checkIn).toContain('JUNIOR_CHECKIN_NOTICE');
    expect(checkIn.indexOf('JUNIOR_CHECKIN_NOTICE')).toBeLessThan(checkIn.indexOf('Save check-in'));
    expect(read('src/app/(dashboard)/wellness/page.tsx')).toContain('junior={lock.junior}');
    expect(read('src/components/wellness/TrendChart.tsx')).toContain('JUNIOR_TREND_EMPTY');
    expect(read('src/app/(dashboard)/parent/routine/page.tsx')).toContain('PARENT_ROUTINE_NOTE');
    expect(read('src/app/(dashboard)/parent/progress/page.tsx')).toContain('PARENT_PROGRESS_NOTE');
  });

  it('puts the junior notice on Expo check-in and recovery screens before save', () => {
    const checkin = read('expo/app/checkin.tsx');
    expect(checkin).toContain('checkinNoticeFor');
    expect(checkin).toContain('canSubmitWellness');
    expect(checkin).not.toMatch(/isJunior \? .*ADULT_CHECKIN_NOTICE/);
    const readiness = read('expo/app/warmup/readiness.tsx');
    expect(readiness).toContain('checkinNoticeFor');
    expect(readiness).toContain('Save check-in');
    expect(readiness.indexOf('checkinNoticeFor')).toBeLessThan(readiness.indexOf('Save check-in'));
    const recovery = read('expo/app/warmup/recovery.tsx');
    expect(recovery).toContain('recoveryNoticeFor');
    expect(recovery.indexOf('recoveryNoticeFor')).toBeLessThan(recovery.indexOf('Save today'));
  });

  it('does not leave the old child-only privacy claims on Wellness screens or parent pages', () => {
    const files = [
      'src/app/(dashboard)/parent/routine/page.tsx',
      'src/app/(dashboard)/parent/progress/page.tsx',
      'src/components/wellness/TrendChart.tsx',
      'src/components/wellness/v1/CheckIn.tsx',
      'src/lib/reports/builders.ts',
      'src/lib/reports/document.ts',
      'src/components/public/pages/pillars/WellnessPillar.tsx',
      'src/components/public/pages/roles/PlayersPage.tsx',
      'expo/app/checkin.tsx',
      'expo/app/warmup/readiness.tsx',
      'expo/app/warmup/recovery.tsx',
      'expo/components/v6/HubLanding.tsx',
    ];
    for (const file of files) {
      const src = read(file);
      for (const phrase of BANNED) expect({ file, phrase, found: src.includes(phrase) }).toEqual({ file, phrase, found: false });
    }
  });
});

describe('Wellness PDF contents stay the same', () => {
  it('still summarises sleep, mood, soreness and stress, and never prints notes', () => {
    const text = reportPlainText(wellnessReport(FIXTURE_WELLNESS_JUNIOR));
    expect(text).toMatch(/Sleep/);
    expect(text).toMatch(/Mood/);
    expect(text).toMatch(/Soreness|freshness/i);
    expect(text).toMatch(/Stress/);
    expect(text).toContain('Notes are never printed');
    expect(text).toContain('verified parent or guardian');
  });

  it('still loads check-in scales and recovery soreness, and never loads notes', () => {
    const load = read('src/lib/reports/load.ts');
    expect(load).toContain("select('check_date, sleep, mood, soreness, stress')");
    expect(load).toContain("select('log_date, soreness')");
    expect(load).not.toMatch(/wellness_readiness'\)\.select\('[^']*notes/);
    expect(load).not.toMatch(/wellness_recovery'\)\.select\('[^']*notes/);
  });

  it('keeps junior Wellness report access with the verified guardian', () => {
    expect(wellnessReportAccess({ viewerId: 'j1', subjectId: 'j1', subjectJunior: true, viewerIsCoach: false, parentVerified: false })).toMatchObject({ ok: false, status: 403 });
    expect(wellnessReportAccess({ viewerId: 'par', subjectId: 'j1', subjectJunior: true, viewerIsCoach: false, parentVerified: true })).toEqual({ ok: true, subjectId: 'j1' });
    expect(wellnessReportAccess({ viewerId: 'c1', subjectId: 'j1', subjectJunior: true, viewerIsCoach: true, parentVerified: false })).toMatchObject({ ok: false, status: 403 });
  });

  it('updates parent and squad report wording without putting soreness on the technique summary', () => {
    const parent = reportPlainText(parentReport({ childFirstName: 'Sam', clips: FIXTURE_CLIPS, latestFix: 'Keep your head still through the shot.' }));
    expect(parent).toContain('Wellness summary');
    expect(parent).toContain('Notes are never printed');
    expect(parent).not.toMatch(/soreness/i);
    expect(parent).not.toContain('Check-ins and mood stay private');
    const empty = reportPlainText(parentReport({ childFirstName: 'Sam', clips: [], latestFix: null }));
    expect(empty).toContain('Wellness summary');
    expect(empty).not.toContain('Check-ins and mood stay private');
    const squad = reportPlainText(squadReport({ coachName: 'Coach', rows: FIXTURE_SQUAD }));
    expect(squad).toContain('Coaches do not see junior check-ins or mood');
    expect(squad).toContain('verified parent or guardian can download a Wellness summary');
  });
});

describe('rendered Wellness privacy copy', () => {
  it('shows the junior notice on the check-in before save, and keeps the adult notice private', () => {
    const junior = renderToStaticMarkup(createElement(CheckIn, { initial: null, junior: true }));
    expect(junior).toContain(JUNIOR_CHECKIN_NOTICE);
    expect(junior).toContain('Save check-in');
    expect(junior.indexOf(JUNIOR_CHECKIN_NOTICE)).toBeLessThan(junior.indexOf('Save check-in'));
    const adult = renderToStaticMarkup(createElement(CheckIn, { initial: null, junior: false }));
    expect(adult).toContain(ADULT_CHECKIN_NOTICE);
    expect(adult).not.toContain('verified parent or guardian can download a summary');
  });

  it('tells a junior the empty trend can be summarised for a verified parent or guardian', () => {
    const junior = renderToStaticMarkup(createElement(TrendChart, { junior: true, days: ['2026-12-01'], rows: [], today: '2026-12-01' }));
    expect(junior).toContain(JUNIOR_TREND_EMPTY);
    const adult = renderToStaticMarkup(createElement(TrendChart, { junior: false, days: ['2026-12-01'], rows: [], today: '2026-12-01' }));
    expect(adult).toContain(ADULT_TREND_EMPTY);
  });

  it('renders the public Wellness page with junior guardian summary wording', () => {
    const html = renderToStaticMarkup(createElement(WellnessPillar));
    expect(html).toContain('verified parent or guardian can download a summary');
    expect(html).not.toContain('Only you can see your check-in');
    expect(html).toContain('Notes are never printed');
    expect(html).toContain('share weekly averages with senior club coaches');
  });

  it('does not claim a junior check-in stays exclusively theirs on the Wellness marketing page', () => {
    const page = read('src/components/features/WellnessPage.tsx');
    expect(page).not.toContain('Your check-in stays yours.');
    expect(page).toContain('Who can see a check-in.');
    expect(page).toContain('verified parent or guardian can download a summary');
  });
});
