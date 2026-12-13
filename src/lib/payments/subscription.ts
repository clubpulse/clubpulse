// Pure. Turns a Square subscription into the status fields the app already reads (player_subscriptions).
// Square: PENDING, ACTIVE, CANCELED, DEACTIVATED, PAUSED. A subscription that is cancelled for the end of the
// month it has paid for stays ACTIVE with a `canceled_date` until that day.

export type SquareSubscription = {
  id: string;
  status?: string;
  canceled_date?: string | null;
  charged_through_date?: string | null;
};

export type SubscriptionState = {
  status: 'active' | 'incomplete' | 'past_due' | 'canceled';
  cancelAtPeriodEnd: boolean;
  /** ISO date the plan runs to, when known. */
  periodEnd: string | null;
};

export function mapSquareSubscription(s: SquareSubscription): SubscriptionState {
  const status = (s.status ?? '').toUpperCase();
  if (status === 'ACTIVE') {
    const ending = !!s.canceled_date;
    return { status: 'active', cancelAtPeriodEnd: ending, periodEnd: (ending ? s.canceled_date : s.charged_through_date) ?? null };
  }
  if (status === 'PENDING') return { status: 'incomplete', cancelAtPeriodEnd: false, periodEnd: null };
  if (status === 'PAUSED') return { status: 'past_due', cancelAtPeriodEnd: false, periodEnd: s.charged_through_date ?? null };
  return { status: 'canceled', cancelAtPeriodEnd: false, periodEnd: s.canceled_date ?? s.charged_through_date ?? null };
}
