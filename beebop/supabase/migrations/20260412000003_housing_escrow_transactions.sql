-- BeeBop Housing - escrow transaction engine for sales and rent

create type housing_tx_type as enum ('sale_purchase', 'rent_lease');

create type housing_tx_stage as enum (
  'draft',
  'reservation_pending',
  'reservation_paid',
  'kyc_pending',
  'kyc_verified',
  'legal_review',
  'deposit_pending',
  'deposit_paid',
  'agreement_pending',
  'final_payment_pending',
  'perfection',
  'completed',
  'cancelled',
  'refunded'
);

create type housing_tx_event_type as enum (
  'transaction_created',
  'stage_advanced',
  'payment_initiated',
  'payment_succeeded',
  'payment_failed',
  'kyc_submitted',
  'kyc_approved',
  'kyc_rejected',
  'legal_review_started',
  'legal_cleared',
  'agreement_signed',
  'funds_released',
  'funds_refunded',
  'cancelled'
);

create type housing_party_doc_type as enum (
  'government_id',
  'proof_of_funds',
  'employment_letter',
  'tenant_reference',
  'sale_agreement',
  'tenancy_agreement',
  'other'
);

create type housing_party_doc_status as enum ('pending', 'approved', 'rejected');

create table housing_transactions (
  id                    uuid primary key default uuid_generate_v4(),
  reference             text not null unique,
  tx_type               housing_tx_type not null,
  property_id           uuid not null references housing_properties(id) on delete restrict,
  owner_id              uuid references profiles(id) on delete set null,
  buyer_id              uuid references profiles(id) on delete set null,
  buyer_name            text not null,
  buyer_email           text not null,
  buyer_phone           text not null,
  target_amount         numeric(14, 2) not null check (target_amount > 0),
  reservation_amount    numeric(14, 2) not null check (reservation_amount > 0),
  deposit_amount        numeric(14, 2),
  balance_amount        numeric(14, 2),
  currency              text not null default 'NGN'
    check (currency ~ '^[A-Z]{3}$'),
  stage                 housing_tx_stage not null default 'draft',
  escrow_balance        numeric(14, 2) not null default 0,
  reservation_paid_at   timestamptz,
  deposit_paid_at       timestamptz,
  escrow_released_at    timestamptz,
  cancelled_at          timestamptz,
  completed_at          timestamptz,
  refunded_at           timestamptz,
  notes                 text,
  metadata              jsonb not null default '{}'::jsonb,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index housing_tx_property_idx on housing_transactions(property_id, created_at desc);
create index housing_tx_buyer_idx on housing_transactions(buyer_id) where buyer_id is not null;
create index housing_tx_stage_idx on housing_transactions(stage);
create index housing_tx_owner_idx on housing_transactions(owner_id) where owner_id is not null;

create trigger housing_transactions_updated_at
  before update on housing_transactions
  for each row execute function update_updated_at();

create table housing_escrow_events (
  id              uuid primary key default uuid_generate_v4(),
  transaction_id  uuid not null references housing_transactions(id) on delete cascade,
  event_type      housing_tx_event_type not null,
  from_stage      housing_tx_stage,
  to_stage        housing_tx_stage,
  amount          numeric(14, 2),
  payment_reference text,
  actor_id        uuid references profiles(id) on delete set null,
  public_note     text,
  internal_note   text,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

create index housing_escrow_events_tx_idx on housing_escrow_events(transaction_id, created_at desc);
create index housing_escrow_events_type_idx on housing_escrow_events(event_type);

create table housing_party_documents (
  id               uuid primary key default uuid_generate_v4(),
  transaction_id   uuid not null references housing_transactions(id) on delete cascade,
  document_type    housing_party_doc_type not null,
  document_name    text not null,
  file_url         text,
  status           housing_party_doc_status not null default 'pending',
  reviewed_by      uuid references profiles(id) on delete set null,
  reviewed_at      timestamptz,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index housing_party_docs_tx_idx on housing_party_documents(transaction_id);

create trigger housing_party_documents_updated_at
  before update on housing_party_documents
  for each row execute function update_updated_at();

alter table housing_transactions enable row level security;
alter table housing_escrow_events enable row level security;
alter table housing_party_documents enable row level security;

-- Buyers can read their own transactions
create policy "housing_tx_buyer_read"
  on housing_transactions for select
  using (auth.uid() is not null and buyer_id = auth.uid());

-- Owners can read transactions on their own properties
create policy "housing_tx_owner_read"
  on housing_transactions for select
  using (
    auth.uid() is not null
    and exists (
      select 1 from housing_properties hp
      where hp.id = housing_transactions.property_id
        and hp.owner_id = auth.uid()
    )
  );

-- Escrow events visible to buyer + owner via the parent transaction
create policy "housing_escrow_events_party_read"
  on housing_escrow_events for select
  using (
    auth.uid() is not null
    and exists (
      select 1 from housing_transactions t
      where t.id = housing_escrow_events.transaction_id
        and (t.buyer_id = auth.uid()
             or exists (
               select 1 from housing_properties hp
               where hp.id = t.property_id and hp.owner_id = auth.uid()
             ))
    )
    and public_note is not null
  );

-- Party docs: only the buyer who uploaded them (writes go through service role)
create policy "housing_party_docs_buyer_read"
  on housing_party_documents for select
  using (
    auth.uid() is not null
    and exists (
      select 1 from housing_transactions t
      where t.id = housing_party_documents.transaction_id
        and t.buyer_id = auth.uid()
    )
  );
