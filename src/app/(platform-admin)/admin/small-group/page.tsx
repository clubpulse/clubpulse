import { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { displayName, formatDateTime, profilesById } from '@/lib/platform-admin';
import { Cell, EmptyState, PageHeader, Table } from '@/components/platform-admin/ui';
import { ActionButton, AdminForm, Field } from '@/components/platform-admin/ActionButton';
import { pounds } from '@/lib/payments/pricing';

export const metadata: Metadata = { title: 'Small-Group Sessions' };

export default async function SmallGroupAdmin() {
  await requireAdmin();
  const db = createAdminClient();
  const { data: sessions } = await db.from('small_group_sessions').select('*').order('starts_at', { ascending: false }).limit(50);
  const ids = (sessions ?? []).map((s) => s.id as string);
  const [{ data: bookings }, { data: interest }] = ids.length
    ? await Promise.all([
        db.from('small_group_bookings').select('session_id, status').in('session_id', ids),
        db.from('small_group_interest').select('session_id, coach_user_id').in('session_id', ids),
      ])
    : [{ data: [] }, { data: [] }];
  const profiles = await profilesById(db, [...(interest ?? []).map((i) => i.coach_user_id as string), ...(sessions ?? []).map((s) => s.assigned_coach_id as string | null)]);
  // Only DBS-verified coaches can express interest (enforced on write); show the check again here.
  const coachIds = [...new Set((interest ?? []).map((i) => i.coach_user_id as string))];
  const { data: dbs } = coachIds.length ? await db.from('dbs_checks').select('user_id, status, expiry_date').in('user_id', coachIds).eq('status', 'valid') : { data: [] };
  const verified = new Set((dbs ?? []).filter((d) => !d.expiry_date || new Date(d.expiry_date as string) > new Date()).map((d) => d.user_id as string));

  return (
    <>
      <PageHeader title="Small-Group Sessions" description="Create and publish adverts at a fixed GBP price. Only SHIFTUP Admin sets the price. Players and parents pay upfront through Square; DBS-verified coaches express interest; you assign one." />
      <h2 className="mb-3 text-lg font-semibold">New advert</h2>
      <AdminForm url="/api/admin/small-group" action="create" submit="Create draft" numbers={['minPlayers', 'maxPlayers']} pounds={['pricePence']}>
        <Field label="Title" name="title" placeholder="Saturday batting small group" />
        <Field label="Venue" name="venue" required={false} placeholder="Riverside CC indoor nets" />
        <Field label="Starts" name="startsAt" type="datetime-local" />
        <Field label="Price per player (GBP)" name="pricePence" type="number" step="0.01" placeholder="18.00" />
        <Field label="Minimum players" name="minPlayers" type="number" defaultValue={4} />
        <Field label="Maximum players" name="maxPlayers" type="number" defaultValue={6} />
        <div className="sm:col-span-2"><Field label="Description" name="description" required={false} placeholder="Who it is for and what they will work on" /></div>
      </AdminForm>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Sessions</h2>
      {!sessions?.length ? <EmptyState icon="" title="No sessions yet">Create a draft above, then publish it.</EmptyState> : (
        <Table headers={['Session', 'Price', 'Paid players', 'Interested DBS-verified coaches', 'Status', 'Actions']}>
          {sessions.map((s) => {
            const paid = (bookings ?? []).filter((b) => b.session_id === s.id && b.status === 'paid').length;
            const coaches = (interest ?? []).filter((i) => i.session_id === s.id && verified.has(i.coach_user_id as string));
            return (
              <tr key={s.id as string}>
                <Cell><b className="text-white">{s.title}</b><br /><span className="text-xs text-neutral-500">{formatDateTime(s.starts_at as string)} · {s.venue ?? 'Venue to confirm'}</span></Cell>
                <Cell>{pounds(s.price_pence as number)}</Cell>
                <Cell>{paid} of {s.min_players}-{s.max_players}</Cell>
                <Cell>
                  {s.status === 'published' ? (coaches.length ? (
                    <div className="grid gap-2">{coaches.map((c) => (
                      <div key={c.coach_user_id as string} className="flex flex-wrap items-center gap-2">
                        <span>{displayName(profiles.get(c.coach_user_id as string))}</span>
                        <PayoutAssign sessionId={s.id as string} coachId={c.coach_user_id as string} suggested={(s.price_pence as number) * Math.max(paid, 1)} />
                      </div>))}</div>
                  ) : <span className="text-neutral-500">None yet</span>) : s.assigned_coach_id ? displayName(profiles.get(s.assigned_coach_id as string)) : '-'}
                </Cell>
                <Cell>{String(s.status)}</Cell>
                <Cell>
                  <div className="flex flex-wrap gap-2">
                    {s.status === 'draft' ? <ActionButton url="/api/admin/small-group" body={{ action: 'publish', sessionId: s.id }} label="Publish" confirm="Publish this advert and notify players, parents and DBS-verified coaches?" /> : null}
                    {s.status === 'assigned' ? <ActionButton url="/api/admin/small-group" body={{ action: 'complete', sessionId: s.id }} label="Mark completed" confirm="Mark completed and release the coach payout to Available?" /> : null}
                    {s.status === 'published' || s.status === 'assigned' ? <ActionButton url="/api/admin/small-group" body={{ action: 'cancel', sessionId: s.id }} label="Cancel & Refund" tone="danger" confirm="Cancel this session and refund every paid player through Square?" /> : null}
                  </div>
                </Cell>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}

function PayoutAssign({ sessionId, coachId, suggested }: { sessionId: string; coachId: string; suggested: number }) {
  return <ActionButton url="/api/admin/small-group" body={{ action: 'assign', sessionId, coachId, payoutPence: Math.round(suggested * 0.95) }} label="Assign Coach" confirm={`Assign this coach? Their payout is set to ${pounds(Math.round(suggested * 0.95))} (paid players total less the 5% SHIFTUP fee) and sits as Pending until you mark the session completed.`} />;
}
