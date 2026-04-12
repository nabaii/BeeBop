-- BeeBop Housing - trust model schema

create type housing_listing_source as enum (
  'owner_self_serve',
  'broker_uploaded',
  'internal_ops'
);

create type housing_trust_tier as enum ('bronze', 'silver', 'gold');

create type housing_verification_status as enum (
  'unverified',
  'pending',
  'in_review',
  'verified',
  'rejected',
  'expired'
);

create type housing_verification_check_type as enum (
  'landlord_identity',
  'property_visit',
  'beacon_validation',
  'walkthrough_capture',
  'utilities_audit',
  'service_charge_audit',
  'title_review',
  'agis_search',
  'encumbrance_check',
  'document_custody'
);

create type housing_verification_check_status as enum (
  'pending',
  'in_progress',
  'passed',
  'failed',
  'waived'
);

create type housing_title_status as enum (
  'unknown',
  'owner_claimed',
  'under_review',
  'agis_verified',
  'issue_found'
);

create type housing_encumbrance_status as enum (
  'unknown',
  'not_checked',
  'clear',
  'encumbered',
  'disputed'
);

create type housing_document_custody_status as enum (
  'not_applicable',
  'not_collected',
  'pending_intake',
  'in_custody',
  'released',
  'returned'
);

create type housing_document_type as enum (
  'certificate_of_occupancy',
  'deed_of_assignment',
  'survey_plan',
  'power_of_attorney',
  'building_approval',
  'service_charge_schedule',
  'tenancy_agreement',
  'means_of_id',
  'other'
);

create type housing_trust_event_type as enum (
  'listing_submitted',
  'verification_requested',
  'verification_started',
  'tier_changed',
  'visit_completed',
  'walkthrough_published',
  'title_cleared',
  'encumbrance_flagged',
  'documents_received',
  'documents_released',
  'escrow_enabled',
  'escrow_disabled'
);

alter table housing_properties
  add column listing_source housing_listing_source not null default 'owner_self_serve',
  add column trust_tier housing_trust_tier not null default 'bronze',
  add column verification_status housing_verification_status not null default 'unverified',
  add column verification_summary text,
  add column trust_public_note text,
  add column last_verified_at timestamptz,
  add column verified_by uuid references profiles(id) on delete set null,
  add column walkthrough_url text,
  add column walkthrough_generated_at timestamptz,
  add column service_charge_amount numeric(14, 2),
  add column service_charge_currency text not null default 'NGN'
    check (service_charge_currency ~ '^[A-Z]{3}$'),
  add column title_status housing_title_status not null default 'unknown',
  add column encumbrance_status housing_encumbrance_status not null default 'unknown',
  add column document_custody_status housing_document_custody_status not null default 'not_applicable',
  add column escrow_enabled boolean not null default false,
  add column agis_verified_at timestamptz,
  add column agis_reference text;

create index housing_props_trust_tier_idx on housing_properties(trust_tier);
create index housing_props_verification_status_idx on housing_properties(verification_status);
create index housing_props_title_status_idx on housing_properties(title_status);
create index housing_props_escrow_enabled_idx on housing_properties(escrow_enabled)
  where escrow_enabled = true;

create or replace function sync_housing_property_trust_fields()
returns trigger as $$
begin
  if new.last_verified_at is null and new.verification_date is not null then
    new.last_verified_at = new.verification_date;
  end if;

  if new.trust_tier is null then
    new.trust_tier = case
      when coalesce(new.verified, false) then 'silver'::housing_trust_tier
      else 'bronze'::housing_trust_tier
    end;
  end if;

  if new.verification_status is null then
    new.verification_status = case
      when coalesce(new.verified, false) then 'verified'::housing_verification_status
      else 'unverified'::housing_verification_status
    end;
  end if;

  if new.trust_tier = 'bronze' and new.verification_status = 'verified' then
    new.trust_tier = 'silver'::housing_trust_tier;
  end if;

  if new.trust_tier in ('silver', 'gold') or new.verification_status = 'verified' then
    new.verified = true;
  else
    new.verified = false;
  end if;

  if new.verified then
    new.verification_date = coalesce(new.verification_date, new.last_verified_at, now());
    new.last_verified_at = coalesce(new.last_verified_at, new.verification_date);
  elsif new.trust_tier = 'bronze' and new.verification_status = 'unverified' then
    new.verification_date = null;
    new.last_verified_at = null;
  end if;

  if new.trust_tier = 'gold' then
    new.verification_status = 'verified'::housing_verification_status;
    new.escrow_enabled = true;

    if new.title_status = 'unknown' then
      new.title_status = 'agis_verified'::housing_title_status;
    end if;

    if new.document_custody_status in ('not_applicable', 'not_collected', 'pending_intake') then
      new.document_custody_status = 'in_custody'::housing_document_custody_status;
    end if;

    new.agis_verified_at = coalesce(new.agis_verified_at, new.last_verified_at, now());
  end if;

  if new.escrow_enabled and new.document_custody_status = 'not_applicable' and new.listing_type = 'sale' then
    new.document_custody_status = 'pending_intake'::housing_document_custody_status;
  end if;

  return new;
end;
$$ language plpgsql;

create trigger housing_properties_trust_sync
  before insert or update on housing_properties
  for each row execute function sync_housing_property_trust_fields();

update housing_properties
set
  listing_source = case
    when verified then 'internal_ops'::housing_listing_source
    else 'owner_self_serve'::housing_listing_source
  end,
  trust_tier = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then 'gold'::housing_trust_tier
    when verified then 'silver'::housing_trust_tier
    else 'bronze'::housing_trust_tier
  end,
  verification_status = case
    when verified then 'verified'::housing_verification_status
    else 'unverified'::housing_verification_status
  end,
  verification_summary = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then
        'AGIS/title-cleared workflow recorded and document custody expected.'
    when verified then
        'BeeBop physical verification completed.'
    else
        'Self-submitted listing pending BeeBop verification.'
  end,
  trust_public_note = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then
        'Gold: title cleared and documents held in BeeBop custody.'
    when verified then
        'Silver: BeeBop physical visit completed.'
    else
        'Bronze: listing information supplied by owner or agent.'
  end,
  last_verified_at = case
    when verified then coalesce(verification_date, created_at)
    else null
  end,
  title_status = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then 'agis_verified'::housing_title_status
    when listing_type = 'sale' then 'owner_claimed'::housing_title_status
    else 'unknown'::housing_title_status
  end,
  encumbrance_status = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then 'clear'::housing_encumbrance_status
    when listing_type = 'sale' then 'not_checked'::housing_encumbrance_status
    else 'unknown'::housing_encumbrance_status
  end,
  document_custody_status = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then 'in_custody'::housing_document_custody_status
    when listing_type = 'sale' then 'not_collected'::housing_document_custody_status
    else 'not_applicable'::housing_document_custody_status
  end,
  escrow_enabled = case
    when listing_type = 'shortlet' and verified then true
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then true
    else false
  end,
  agis_verified_at = case
    when listing_type = 'sale'
      and verified
      and coalesce(knowledge_document, '') ilike '%escrow%' then coalesce(verification_date, created_at)
    else null
  end;

create table housing_verification_cases (
  id uuid primary key default uuid_generate_v4(),
  property_id uuid not null references housing_properties(id) on delete cascade,
  target_tier housing_trust_tier not null,
  status housing_verification_status not null default 'pending',
  requested_by uuid references profiles(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz,
  summary text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index housing_verification_cases_property_idx
  on housing_verification_cases(property_id, created_at desc);
create index housing_verification_cases_assigned_idx
  on housing_verification_cases(assigned_to);
create unique index housing_verification_cases_open_idx
  on housing_verification_cases(property_id)
  where status in ('pending', 'in_review');

create table housing_verification_checks (
  id uuid primary key default uuid_generate_v4(),
  verification_case_id uuid not null references housing_verification_cases(id) on delete cascade,
  property_id uuid not null references housing_properties(id) on delete cascade,
  check_type housing_verification_check_type not null,
  status housing_verification_check_status not null default 'pending',
  performed_by uuid references profiles(id) on delete set null,
  performed_at timestamptz,
  due_at timestamptz,
  evidence_urls jsonb not null default '[]',
  findings jsonb not null default '{}'::jsonb,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index housing_verification_checks_case_type_idx
  on housing_verification_checks(verification_case_id, check_type);
create index housing_verification_checks_property_idx
  on housing_verification_checks(property_id, check_type);

create table housing_property_documents (
  id uuid primary key default uuid_generate_v4(),
  property_id uuid not null references housing_properties(id) on delete cascade,
  verification_case_id uuid references housing_verification_cases(id) on delete set null,
  document_type housing_document_type not null,
  document_name text not null,
  issuer text,
  document_number text,
  file_url text,
  custody_status housing_document_custody_status not null default 'not_collected',
  received_at timestamptz,
  released_at timestamptz,
  held_by uuid references profiles(id) on delete set null,
  is_primary_title boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index housing_property_documents_property_idx
  on housing_property_documents(property_id, document_type);
create index housing_property_documents_custody_idx
  on housing_property_documents(custody_status);

create table housing_trust_events (
  id uuid primary key default uuid_generate_v4(),
  property_id uuid not null references housing_properties(id) on delete cascade,
  verification_case_id uuid references housing_verification_cases(id) on delete set null,
  event_type housing_trust_event_type not null,
  actor_id uuid references profiles(id) on delete set null,
  public_note text,
  internal_note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index housing_trust_events_property_idx
  on housing_trust_events(property_id, created_at desc);
create index housing_trust_events_case_idx
  on housing_trust_events(verification_case_id, created_at desc);

create trigger housing_verification_cases_updated_at
  before update on housing_verification_cases
  for each row execute function update_updated_at();

create trigger housing_verification_checks_updated_at
  before update on housing_verification_checks
  for each row execute function update_updated_at();

create trigger housing_property_documents_updated_at
  before update on housing_property_documents
  for each row execute function update_updated_at();

insert into housing_trust_events (property_id, event_type, public_note, metadata)
select
  id,
  case
    when trust_tier = 'gold' then 'title_cleared'::housing_trust_event_type
    when trust_tier = 'silver' then 'visit_completed'::housing_trust_event_type
    else 'listing_submitted'::housing_trust_event_type
  end,
  trust_public_note,
  jsonb_build_object(
    'backfilled', true,
    'trust_tier', trust_tier,
    'verification_status', verification_status
  )
from housing_properties;

alter table housing_verification_cases enable row level security;
alter table housing_verification_checks enable row level security;
alter table housing_property_documents enable row level security;
alter table housing_trust_events enable row level security;
