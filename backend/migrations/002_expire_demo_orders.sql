-- Proposed only: apply after the backend expiration checks are deployed and
-- after obtaining approval for the scheduled changes to existing orders.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'expire-unpaid-demo-orders',
  '* * * * *',
  $job$
    UPDATE public.orders
    SET status = 'cancelled'
    WHERE payment_method = 'card'
      AND payment_status = 'pending'
      AND status = 'pending'
      AND created_at::timestamptz <= now() - interval '30 minutes';
  $job$
);

COMMIT;
