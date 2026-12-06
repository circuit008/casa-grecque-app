-- Applied to the existing project through the Supabase SQL editor, not the CLI.
-- Do not reapply without reviewing the existing scheduled job and obtaining approval.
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
