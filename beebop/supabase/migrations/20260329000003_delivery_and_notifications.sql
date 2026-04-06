-- ─────────────────────────────────────────────────────────────────────────────
-- BeeBop — Delivery Tracking & Notification Columns
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Make user_id nullable so guest orders work at MVP stage
alter table orders alter column user_id drop not null;

-- 2. Add customer contact info (for SMS/WhatsApp notifications)
alter table orders
  add column if not exists customer_phone text,
  add column if not exists customer_email text;

-- 3. Add status history log (append-only jsonb array)
--    Each entry: { status, timestamp, updated_by, notes }
alter table orders
  add column if not exists status_history jsonb not null default '[]';

-- 4. Update the insert policy to allow guest (null user_id) inserts
--    Service role bypasses RLS, but keep the policy tidy
drop policy if exists "orders_own_insert" on orders;

create policy "orders_own_insert"
  on orders for insert
  with check (
    (auth.uid() = user_id) or (user_id is null)
  );

-- 5. Initialise status_history for any pre-existing confirmed orders
update orders
set status_history = jsonb_build_array(
  jsonb_build_object(
    'status',     status,
    'timestamp',  coalesce(paid_at, created_at),
    'updated_by', 'system',
    'notes',      null
  )
)
where status != 'pending_payment'
  and status_history = '[]'::jsonb;
