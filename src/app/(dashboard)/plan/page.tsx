import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getPlayerPlan } from '@/lib/billing/player';
import { PLAYER_PLANS, pounds } from '@/lib/billing/player-plans';
import { ManagePlanButton, PlanOptions } from '@/components/plan/PlanOptions';
import { PlanStatusPanel } from '@/components/phase10c/PlanStatusPanel';
import '@/components/phase10c/p10c.css';
import { formatDate } from '@/lib/utils/format';

export const metadata = { title: 'My plan' };

// A player's own paid plan. Clubs do not pay here: they contact us and sign an agreement.
export default async function PlanPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const user = await requireUser();
  const [{ paid }, view] = await Promise.all([searchParams, getPlayerPlan(user.id)]);
  const { current, offer } = view;

  const state = current?.status === 'past_due' ? 'warn' : undefined;
  return (
    <div className="p10c p10c-page">
      <header className="p10c-head">
        <h1>My plan</h1>
        <p>
          {view.verifiedClubMember ? 'You are a verified club member, so 20% comes off every plan below.' : 'Choose a plan for yourself. You can cancel it at any time.'}
        </p>
      </header>

      {paid && !current && (
        <PlanStatusPanel title="Thank you">
          Your payment is being confirmed. This usually takes a few seconds: refresh this page shortly.
        </PlanStatusPanel>
      )}

      {current ? (
        <PlanStatusPanel
          active
          tone={state}
          title={`${PLAYER_PLANS[current.plan].label}${current.kind === 'club_addon' ? ' member add-on' : ''}${current.pence ? ` · ${pounds(current.pence)} a month` : ''}`}
          action={<div><ManagePlanButton /></div>}
        >
          {current.status === 'past_due'
            ? 'Your last payment did not go through. Update your card to keep your plan.'
            : current.endsAtPeriodEnd
              ? `Cancelled. You keep your plan until ${current.renews ? formatDate(current.renews) : 'the end of the month you have paid for'}.`
              : current.renews ? `Renews on ${formatDate(current.renews)}.` : 'Active.'}
        </PlanStatusPanel>
      ) : view.junior ? (
        <PlanStatusPanel title="Junior account">
          A parent or guardian needs to choose and pay for a plan. Ask them to sign in to their own account.
        </PlanStatusPanel>
      ) : view.enabled ? (
        <PlanOptions offer={offer} verifiedClubMember={view.verifiedClubMember} />
      ) : (
        <PlanStatusPanel title="Online payment opens soon">
          Until then, <Link href="/contact" className="p10c-link">tell us which plan you would like</Link> and we will set it up for you.
        </PlanStatusPanel>
      )}

      <p className="p10c-muted">
        Individual players can ask for a refund within 14 days: see our <Link href="/refunds" className="p10c-link">refund policy</Link>.
        Clubs do not pay here. <Link href="/contact" className="p10c-link">Contact us</Link> about a club plan.
      </p>
    </div>
  );
}
