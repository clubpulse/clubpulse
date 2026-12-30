// Phase 08C preview: the real club member, finance, squad and fixture presentation components with clearly labelled SYNTHETIC fixtures.
// Nothing here is real data. Every name is a placeholder and the club is "Example Cricket Club".
import type { ReactNode } from 'react';
import { FinanceView } from '@/components/finance/FinanceView';
import { JoinView } from '@/components/club/JoinView';
import { FixturesView, SquadView } from '@/components/availability/FixturesView';
import type { FinanceEntry, FinanceMonthSummary } from '@/lib/types/finance';
import type { FixtureWithMyStatus } from '@/lib/types/availability';
import type { SelectionRow } from '@/lib/actions/xi-selection';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>;

const e = (i: number, type: 'income' | 'expense', category: string, description: string, pence: number, date: string): FinanceEntry => ({
  id: `e${i}`, club_id: 'example', entry_type: type, category, description, amount_pence: pence, entry_date: date, created_at: date,
});
const ENTRIES: FinanceEntry[] = [
  e(1, 'income', 'Match Fees', 'Saturday league match fees', 22000, '2026-12-14'),
  e(2, 'expense', 'Equipment', 'Match balls, one dozen', 18900, '2026-12-10'),
  e(3, 'income', 'Annual Memberships', 'Membership renewals', 64500, '2026-12-03'),
  e(4, 'expense', 'Ground Hire', 'Indoor nets, winter block', 36000, '2026-11-28'),
  e(5, 'income', 'Fundraising', 'Quiz night', 41250, '2026-11-20'),
];
const MONTHS: FinanceMonthSummary[] = [
  { month: '2026-12-01', total_income_pence: 128000, total_expense_pence: 84000, net_pence: 44000, entry_count: 9 },
  { month: '2026-11-01', total_income_pence: 96000, total_expense_pence: 101000, net_pence: -5000, entry_count: 11 },
  { month: '2026-10-01', total_income_pence: 143000, total_expense_pence: 62000, net_pence: 81000, entry_count: 8 },
  { month: '2026-09-01', total_income_pence: 87000, total_expense_pence: 55000, net_pence: 32000, entry_count: 7 },
];

export function FinancePreview({ state }: { state: 'populated' | 'empty' | 'unavailable' | 'no-club' }) {
  if (state === 'no-club') return <Box label="finance, person not in a club"><FinanceView state="no-club" stats={null} summaries={[]} entries={[]} /></Box>;
  if (state === 'unavailable') return <Box label="finance, figures could not load"><FinanceView stats={null} summaries={[]} entries={[]} unavailable /></Box>;
  if (state === 'empty') return <Box label="finance, nothing logged"><FinanceView stats={{ total_income_pence: 0, total_expense_pence: 0, net_pence: 0 }} summaries={[]} entries={[]} /></Box>;
  return <Box label="finance, invented entries"><FinanceView stats={{ total_income_pence: 454750, total_expense_pence: 337900, net_pence: 116850 }} summaries={MONTHS} entries={ENTRIES} /></Box>;
}

export function JoinPreview({ state }: { state: 'populated' | 'empty' }) {
  const people = [{ userId: 'a', name: 'Sample Member A' }, { userId: 'b', name: 'Sample Member B' }];
  const verified = [{ userId: 'c', name: 'Sample Member C' }, { userId: 'd', name: 'Sample Member D' }, { userId: 'e', name: 'Sample Member E' }];
  return (
    <Box label={`join and member approvals, ${state}`}>
      <JoinView clubId="example" clubName="Example Cricket Club" code={state === 'empty' ? null : 'EXAMPLE1'} link={state === 'empty' ? null : 'https://example.invalid/join/sample'} pending={state === 'empty' ? [] : people} verified={state === 'empty' ? [] : verified} />
    </Box>
  );
}

const fx = (id: string, opponent: string, date: string, format: string, my_status: FixtureWithMyStatus['my_status'], xi?: FixtureWithMyStatus['xi']): FixtureWithMyStatus =>
  ({ id, club_id: 'example', opponent, match_date: date, match_time: '13:00:00', venue: 'Example Ground', format, my_status, my_note: null, xi } as unknown as FixtureWithMyStatus);
export function FixturesPreview({ state }: { state: 'populated' | 'empty' | 'no-club' }) {
  if (state === 'no-club') return <Box label="fixtures, person not in a club"><FixturesView noClub fixtures={[]} canSelect={false} /></Box>;
  const list = state === 'empty' ? [] : [fx('1', 'Sample CC', '2027-04-24', 'league', 'available', 'in'), fx('2', 'Sample Village CC', '2027-05-01', 'cup', 'maybe', 'pending'), fx('3', 'Example Town CC', '2027-05-08', 'friendly', 'unavailable', 'out')];
  return <Box label={`fixtures and availability, ${state}`}><FixturesView clubName="Example Cricket Club" fixtures={list} canSelect={state !== 'empty'} /></Box>;
}

export function SquadPreview({ state }: { state: 'populated' | 'empty' }) {
  const players = Array.from({ length: 14 }, (_, i) => ({
    user_id: `p${i}`, display_name: `Sample Player ${String.fromCharCode(65 + i)}`, full_name: `Sample Player ${String.fromCharCode(65 + i)}`,
    status: (['available', 'available', 'available', 'maybe', 'unknown', 'unavailable'] as const)[i % 6],
  }));
  const row = { id: 'f1', club_id: 'example', opponent: 'Sample CC', match_date: '2027-04-24', match_time: '13:00:00', venue: 'Example Ground', format: 'league',
    counts: { available: 7, maybe: 2, unavailable: 3, unknown: 2 }, players, selection: null } as unknown as SelectionRow;
  return <Box label={`squad selection, ${state}`}><SquadView rows={state === 'empty' ? [] : [row]} /></Box>;
}
