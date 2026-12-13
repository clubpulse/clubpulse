import { mapSquareSubscription } from '@/lib/payments/subscription';

describe('mapSquareSubscription', () => {
  it('is active and renewing', () => {
    expect(mapSquareSubscription({ id: 's', status: 'ACTIVE', charged_through_date: '2027-01-13' })).toEqual({ status: 'active', cancelAtPeriodEnd: false, periodEnd: '2027-01-13' });
  });
  it('stays active until the cancel date once cancelled', () => {
    expect(mapSquareSubscription({ id: 's', status: 'ACTIVE', canceled_date: '2027-01-13', charged_through_date: '2027-01-13' })).toEqual({ status: 'active', cancelAtPeriodEnd: true, periodEnd: '2027-01-13' });
  });
  it('ends when Square says so', () => {
    expect(mapSquareSubscription({ id: 's', status: 'CANCELED' }).status).toBe('canceled');
    expect(mapSquareSubscription({ id: 's', status: 'DEACTIVATED' }).status).toBe('canceled');
    expect(mapSquareSubscription({ id: 's', status: 'PENDING' }).status).toBe('incomplete');
    expect(mapSquareSubscription({ id: 's', status: 'PAUSED' }).status).toBe('past_due');
  });
});
