-- A refund that does not go through must not look like a payment that never happened.
-- square_payments.status allowed created, paid, refunded and failed. Fulfilment was marking a
-- charged-but-not-refunded row as failed and clearing paid_at, which is the same shape as a checkout
-- that never took any money. refund_failed keeps the charge visible and is safe to retry.
-- Idempotent. Apply by hand after a backup. Do not apply it from CI or an agent.

ALTER TABLE public.square_payments DROP CONSTRAINT IF EXISTS square_payments_status_check;
ALTER TABLE public.square_payments ADD CONSTRAINT square_payments_status_check
  CHECK (status IN ('created', 'paid', 'refunded', 'failed', 'refund_failed'));
