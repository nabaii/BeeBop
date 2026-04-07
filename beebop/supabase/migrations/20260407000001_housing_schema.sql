-- ─────────────────────────────────────────────────────────────────────────────
-- BeeBop Housing — Schema
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Enums ────────────────────────────────────────────────────────────────────

create type listing_type as enum ('shortlet', 'sale', 'rent');

create type property_status as enum (
  'draft',
  'active',
  'under_offer',
  'sold',
  'delisted'
);

create type price_period_type as enum ('per_night', 'per_year', 'total');

create type housing_booking_status as enum (
  'pending_payment',
  'confirmed',
  'checked_in',
  'completed',
  'cancelled'
);

-- ─── Properties ───────────────────────────────────────────────────────────────

create table housing_properties (
  id                   uuid primary key default uuid_generate_v4(),
  owner_id             uuid references profiles(id) on delete set null,
  listing_type         listing_type not null,
  status               property_status not null default 'draft',
  title                text not null,
  address              text not null,
  area                 text not null,  -- neighbourhood: Maitama, Jahi, Wuse 2, etc.
  city                 text not null default 'Abuja',
  lat                  numeric(10, 7),
  lng                  numeric(10, 7),
  price                numeric(14, 2) not null check (price > 0),
  price_period         price_period_type not null,
  bedrooms             int not null check (bedrooms >= 0),
  bathrooms            int not null check (bathrooms >= 0),
  plot_size_sqm        numeric(10, 2),
  building_size_sqm    numeric(10, 2),
  description          text,
  amenities            text[],             -- quick-list: ['wifi', 'generator', 'pool', ...]
  photos               jsonb not null default '[]',  -- array of {url, caption}
  thumbnail_url        text,
  verified             boolean not null default false,
  verification_date    timestamptz,
  knowledge_document   text,              -- AI-readable summary injected into property chat
  -- Full-text search
  search_vector        tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(area, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(city, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) stored,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index housing_props_search_idx    on housing_properties using gin(search_vector);
create index housing_props_type_idx      on housing_properties(listing_type);
create index housing_props_status_idx    on housing_properties(status) where status = 'active';
create index housing_props_area_idx      on housing_properties(lower(area));
create index housing_props_city_idx      on housing_properties(lower(city));
create index housing_props_price_idx     on housing_properties(price);
create index housing_props_beds_idx      on housing_properties(bedrooms);

-- ─── Property Specifications ──────────────────────────────────────────────────
-- Rich onboarding data that powers the AI knowledge base

create table housing_property_specs (
  id            uuid primary key default uuid_generate_v4(),
  property_id   uuid not null references housing_properties(id) on delete cascade,
  rooms         jsonb,  -- [{name, width_m, length_m, height_m, flooring, windows}]
  power         jsonb,  -- {grid_hrs_avg, generator_kva, inverter, solar, avg_monthly_bill}
  water         jsonb,  -- {source, borehole_depth_m, storage_liters, pressure}
  security      jsonb,  -- {gated_estate, guards_24hr, cctv, perimeter_wall_m}
  parking       jsonb,  -- {covered_slots, open_slots}
  internet      jsonb,  -- {fibre, providers, avg_speed_mbps}
  finishes      jsonb,  -- {wall_finish, ceiling_type, kitchen_fittings, bathroom_fittings}
  compound      jsonb,  -- {boys_quarter, bq_rooms, garden, swimming_pool, fence_type}
  access        jsonb,  -- {road_type, road_condition, nearest_major_road, flood_risk}
  neighbourhood jsonb,  -- {schools, hospitals, markets, landmarks, noise_level}
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index housing_specs_property_idx on housing_property_specs(property_id);

-- ─── Bookings (Short-Lets) ────────────────────────────────────────────────────

create table housing_bookings (
  id               uuid primary key default uuid_generate_v4(),
  property_id      uuid not null references housing_properties(id) on delete restrict,
  guest_name       text not null,
  guest_email      text not null,
  guest_phone      text not null,
  check_in         date not null,
  check_out        date not null,
  nights           int not null generated always as (check_out - check_in) stored,
  price_per_night  numeric(12, 2) not null,
  total_amount     numeric(14, 2) not null,
  service_fee      numeric(12, 2) not null default 0,
  status           housing_booking_status not null default 'pending_payment',
  payment_reference text unique,
  escrow_released  boolean not null default false,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint valid_dates check (check_out > check_in)
);

create index housing_bookings_property_idx  on housing_bookings(property_id);
create index housing_bookings_dates_idx     on housing_bookings(property_id, check_in, check_out);
create index housing_bookings_status_idx    on housing_bookings(status);

-- ─── Site Visit Requests ─────────────────────────────────────────────────────

create table housing_visit_requests (
  id           uuid primary key default uuid_generate_v4(),
  property_id  uuid not null references housing_properties(id) on delete cascade,
  requester_name  text not null,
  requester_email text,
  requester_phone text not null,
  preferred_date  date,
  status       text not null default 'pending' check (status in ('pending', 'scheduled', 'completed', 'cancelled')),
  notes        text,
  created_at   timestamptz not null default now()
);

create index housing_visits_property_idx on housing_visit_requests(property_id);

-- ─── Housing Conversations ───────────────────────────────────────────────────

create table housing_conversations (
  id           uuid primary key default uuid_generate_v4(),
  property_id  uuid references housing_properties(id) on delete set null,
  session_id   text not null,
  -- 'search' = discovery chat, 'property' = per-property chat
  conv_type    text not null default 'search' check (conv_type in ('search', 'property')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index housing_convs_session_idx  on housing_conversations(session_id);
create index housing_convs_property_idx on housing_conversations(property_id);

-- ─── Triggers: updated_at ─────────────────────────────────────────────────────

create trigger housing_properties_updated_at
  before update on housing_properties
  for each row execute function update_updated_at();

create trigger housing_specs_updated_at
  before update on housing_property_specs
  for each row execute function update_updated_at();

create trigger housing_bookings_updated_at
  before update on housing_bookings
  for each row execute function update_updated_at();

create trigger housing_conversations_updated_at
  before update on housing_conversations
  for each row execute function update_updated_at();

-- ─── RLS ──────────────────────────────────────────────────────────────────────

alter table housing_properties      enable row level security;
alter table housing_property_specs  enable row level security;
alter table housing_bookings        enable row level security;
alter table housing_visit_requests  enable row level security;
alter table housing_conversations   enable row level security;

-- Active properties are public to read
create policy "housing_props_public_read"
  on housing_properties for select
  using (status = 'active');

-- Specs are readable for active properties
create policy "housing_specs_public_read"
  on housing_property_specs for select
  using (
    exists (
      select 1 from housing_properties hp
      where hp.id = housing_property_specs.property_id
        and hp.status = 'active'
    )
  );

-- Bookings: service_role only (guests interact through API)
-- No public-facing RLS for bookings — all writes go through service_role

-- Visit requests: insert allowed for anyone; reads are service_role only
create policy "housing_visits_public_insert"
  on housing_visit_requests for insert
  with check (true);
