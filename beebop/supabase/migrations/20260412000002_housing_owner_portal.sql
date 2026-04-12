-- BeeBop Housing - owner portal, media, and RLS for self-serve listings

-- ─── Owner profile (1:1 with profiles / auth.users) ───────────────────────────

create type housing_owner_role as enum ('owner', 'broker');
create type housing_owner_kyc_status as enum (
  'unverified',
  'pending',
  'verified',
  'rejected'
);

create table housing_owner_profiles (
  id                 uuid primary key references profiles(id) on delete cascade,
  display_name       text not null,
  legal_name         text,
  phone              text,
  role               housing_owner_role not null default 'owner',
  kyc_status         housing_owner_kyc_status not null default 'unverified',
  kyc_submitted_at   timestamptz,
  kyc_verified_at    timestamptz,
  kyc_notes          text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index housing_owner_profiles_kyc_idx on housing_owner_profiles(kyc_status);

create trigger housing_owner_profiles_updated_at
  before update on housing_owner_profiles
  for each row execute function update_updated_at();

alter table housing_owner_profiles enable row level security;

create policy "housing_owner_profiles_own_read"
  on housing_owner_profiles for select
  using (auth.uid() = id);

create policy "housing_owner_profiles_own_upsert"
  on housing_owner_profiles for insert
  with check (auth.uid() = id);

create policy "housing_owner_profiles_own_update"
  on housing_owner_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ─── Owner RLS on housing_properties + specs ─────────────────────────────────

-- Owners can see ALL their own listings regardless of status (drafts, pending, etc.)
create policy "housing_props_owner_read"
  on housing_properties for select
  using (auth.uid() is not null and owner_id = auth.uid());

-- Owners can create listings (status forced to 'draft' in API; trigger also safeguards trust fields)
create policy "housing_props_owner_insert"
  on housing_properties for insert
  with check (auth.uid() is not null and owner_id = auth.uid());

-- Owners can update their own rows (trigger below strips trust fields)
create policy "housing_props_owner_update"
  on housing_properties for update
  using (auth.uid() is not null and owner_id = auth.uid())
  with check (auth.uid() is not null and owner_id = auth.uid());

create policy "housing_specs_owner_read"
  on housing_property_specs for select
  using (
    exists (
      select 1 from housing_properties hp
      where hp.id = housing_property_specs.property_id
        and hp.owner_id = auth.uid()
    )
  );

create policy "housing_specs_owner_write"
  on housing_property_specs for all
  using (
    exists (
      select 1 from housing_properties hp
      where hp.id = housing_property_specs.property_id
        and hp.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from housing_properties hp
      where hp.id = housing_property_specs.property_id
        and hp.owner_id = auth.uid()
    )
  );

-- Trust-field guard: prevent owners from self-promoting tiers or flipping escrow/verification.
-- Runs BEFORE the existing sync_housing_property_trust_fields trigger; if auth.uid() = owner_id
-- we roll trust fields back to the OLD row.
create or replace function housing_props_guard_owner_trust_writes()
returns trigger as $$
declare
  actor uuid;
begin
  actor := nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;

  if tg_op = 'UPDATE' and actor is not null and new.owner_id = actor then
    new.trust_tier              := old.trust_tier;
    new.verification_status     := old.verification_status;
    new.verification_summary    := old.verification_summary;
    new.trust_public_note       := old.trust_public_note;
    new.last_verified_at        := old.last_verified_at;
    new.verified_by             := old.verified_by;
    new.verified                := old.verified;
    new.verification_date       := old.verification_date;
    new.title_status            := old.title_status;
    new.encumbrance_status      := old.encumbrance_status;
    new.document_custody_status := old.document_custody_status;
    new.escrow_enabled          := old.escrow_enabled;
    new.agis_verified_at        := old.agis_verified_at;
    new.agis_reference          := old.agis_reference;
    new.listing_source          := old.listing_source;
    -- An owner can still delist or draft-save; prevent self-activating.
    if old.status in ('draft', 'delisted') and new.status = 'active' then
      new.status := old.status;
    end if;
  end if;

  if tg_op = 'INSERT' and actor is not null and new.owner_id = actor then
    new.trust_tier          := 'bronze';
    new.verification_status := 'unverified';
    new.listing_source      := 'owner_self_serve';
    new.verified            := false;
    new.verification_date   := null;
    new.escrow_enabled      := false;
    new.status              := 'draft';
  end if;

  return new;
end;
$$ language plpgsql;

create trigger housing_properties_owner_guard
  before insert or update on housing_properties
  for each row execute function housing_props_guard_owner_trust_writes();

-- Ensure guard runs BEFORE the trust-sync trigger (alphabetical order in Postgres).
-- housing_properties_owner_guard < housing_properties_trust_sync ✓

-- Owners can read trust events and verification cases on their own properties.
create policy "housing_trust_events_owner_read"
  on housing_trust_events for select
  using (
    exists (
      select 1 from housing_properties hp
      where hp.id = housing_trust_events.property_id
        and hp.owner_id = auth.uid()
    )
    and public_note is not null
  );

create policy "housing_verification_cases_owner_read"
  on housing_verification_cases for select
  using (
    exists (
      select 1 from housing_properties hp
      where hp.id = housing_verification_cases.property_id
        and hp.owner_id = auth.uid()
    )
  );

-- ─── Storage bucket for listing media ────────────────────────────────────────

insert into storage.buckets (id, name, public)
values ('housing-media', 'housing-media', true)
on conflict (id) do nothing;

-- Read: public
drop policy if exists "housing_media_public_read" on storage.objects;
create policy "housing_media_public_read"
  on storage.objects for select
  using (bucket_id = 'housing-media');

-- Upload: only authenticated users, and only under owners/{uid}/ prefix
drop policy if exists "housing_media_owner_insert" on storage.objects;
create policy "housing_media_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'housing-media'
    and (storage.foldername(name))[1] = 'owners'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "housing_media_owner_delete" on storage.objects;
create policy "housing_media_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'housing-media'
    and (storage.foldername(name))[1] = 'owners'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
