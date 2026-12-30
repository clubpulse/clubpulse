import { drillAction, endSentence, focusClause, joinFocusTail, joinSentences } from '@/lib/reports/meaning';
import { squadReport } from '@/lib/reports/builders';
import { reportPlainText } from '@/lib/reports/model';
import { FIXTURE_SQUAD } from '@/lib/reports/fixtures';

describe('report sentence joiner', () => {
  it('strips a trailing stop so a focus can sit inside a longer sentence', () => {
    expect(focusClause('Keep your head still through the shot.')).toBe('Keep your head still through the shot');
    expect(joinFocusTail('Next squad session: 15 minutes on', 'Keep your head still through the shot.', 'then film one ball each')).toBe(
      'Next squad session: 15 minutes on Keep your head still through the shot, then film one ball each.',
    );
    expect(joinFocusTail('Next squad session: 15 minutes on', 'Keep your head still through the shot.', 'then film one ball each')).not.toContain('.,');
  });

  it('never leaves doubled stops or a stop before a comma', () => {
    expect(endSentence('Keep your head still through the shot..')).toBe('Keep your head still through the shot.');
    expect(endSentence('Keep your head still through the shot.,')).toBe('Keep your head still through the shot.');
    expect(joinSentences('Keep your head still through the shot.', 'Do it slowly five times.')).toBe(
      'Keep your head still through the shot. Do it slowly five times.',
    );
    expect(drillAction('Keep your head still through the shot.', null)).toBe(
      'Next session: Keep your head still through the shot. Do it slowly five times, then film one ball and check that point.',
    );
  });

  it('keeps the squad One action free of joined punctuation', () => {
    const text = reportPlainText(squadReport({ coachName: 'Coach', rows: FIXTURE_SQUAD }));
    expect(text).toContain('Next squad session: 15 minutes on Keep your head still through the shot, then film one ball each.');
    expect(text).not.toMatch(/\.,|\.\./);
  });
});
