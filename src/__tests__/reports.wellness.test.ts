import { wellnessReport } from '@/lib/reports/wellness';
import { wellnessReportAccess } from '@/lib/reports/access';
import { reportPlainText } from '@/lib/reports/model';
import { hasForbiddenMarks } from '@/lib/reports/text';
import { FIXTURE_WELLNESS_ENOUGH, FIXTURE_WELLNESS_JUNIOR, FIXTURE_WELLNESS_SHORT } from '@/lib/reports/fixtures';
import { renderReportPdf } from '@/lib/reports/document';
import { PDFDocument } from 'pdf-lib';

describe('wellness report builder', () => {
  it('gives a plain verdict when there are enough check-ins, and never prints notes', () => {
    const doc = wellnessReport(FIXTURE_WELLNESS_ENOUGH);
    const text = reportPlainText(doc);
    expect(text).toMatch(/Mostly steady|harder few weeks|Sleep dropped/);
    expect(text).toContain('Check-in days');
    expect(text).toContain('One action');
    expect(text).toContain('Notes are never printed');
    expect(text).not.toMatch(/mental health score|diagnos|clinical/i);
    expect(text).not.toMatch(/Alex Player notes|private note/i);
    expect(hasForbiddenMarks(text)).toBe(false);
  });

  it('refuses a verdict when there are fewer than 8 check-ins', () => {
    const text = reportPlainText(wellnessReport(FIXTURE_WELLNESS_SHORT));
    expect(text).toContain("isn't enough to judge yet");
    expect(text).not.toMatch(/Mostly steady/);
  });

  it('writes the junior report for the guardian and points to Childline when low mood repeats', () => {
    const text = reportPlainText(wellnessReport(FIXTURE_WELLNESS_JUNIOR));
    expect(text).toContain('verified parent or guardian');
    expect(text).toContain('Childline');
    expect(text).toContain('0800 1111');
    expect(text).not.toMatch(/squad|ranking|other players/i);
  });

  it('closes the loop with the last action when earlier weeks exist', () => {
    expect(reportPlainText(wellnessReport(FIXTURE_WELLNESS_ENOUGH))).toMatch(/Last time the action was/);
  });

  it('renders a PDF of at most 2 pages', async () => {
    for (const fixture of [FIXTURE_WELLNESS_ENOUGH, FIXTURE_WELLNESS_SHORT, FIXTURE_WELLNESS_JUNIOR]) {
      const bytes = await renderReportPdf(wellnessReport(fixture));
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBeLessThanOrEqual(2);
    }
  });
});

describe('wellness report access', () => {
  it('lets an adult download only their own report', () => {
    expect(wellnessReportAccess({ viewerId: 'p1', subjectId: 'p1', subjectJunior: false, viewerIsCoach: false, parentVerified: false })).toEqual({ ok: true, subjectId: 'p1' });
    expect(wellnessReportAccess({ viewerId: 'p1', subjectId: 'p2', subjectJunior: false, viewerIsCoach: false, parentVerified: false })).toMatchObject({ ok: false, status: 403 });
  });

  it('never gives the report to a coach, and never lets a junior download their own', () => {
    expect(wellnessReportAccess({ viewerId: 'c1', subjectId: 'p1', subjectJunior: false, viewerIsCoach: true, parentVerified: false })).toMatchObject({ ok: false, status: 403 });
    expect(wellnessReportAccess({ viewerId: 'j1', subjectId: 'j1', subjectJunior: true, viewerIsCoach: false, parentVerified: false })).toMatchObject({ ok: false, status: 403 });
  });

  it('lets a verified guardian download a junior report', () => {
    expect(wellnessReportAccess({ viewerId: 'par', subjectId: 'j1', subjectJunior: true, viewerIsCoach: false, parentVerified: true })).toEqual({ ok: true, subjectId: 'j1' });
    expect(wellnessReportAccess({ viewerId: 'par', subjectId: 'j1', subjectJunior: true, viewerIsCoach: false, parentVerified: false })).toMatchObject({ ok: false, status: 403 });
  });
});
