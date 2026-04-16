-- Per-room inventory for student housing properties.
-- A single student property (e.g. "Wracehall") has many rooms of different
-- unit types; each room tracks total vs. available beds so buyers can see
-- live spaces remaining.

create type student_unit_type as enum (
  'studio',
  'two_man',
  'three_man',
  'four_man',
  'five_man',
  'six_man'
);

create table housing_student_rooms (
  id                uuid primary key default uuid_generate_v4(),
  property_id       uuid not null references housing_properties(id) on delete cascade,
  unit_type         student_unit_type not null,
  label             text,
  total_beds        int not null check (total_beds between 1 and 10),
  beds_available    int not null default 0 check (beds_available >= 0),
  price_per_bed     numeric(14, 2),
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (beds_available <= total_beds)
);

create index housing_student_rooms_property_idx on housing_student_rooms(property_id);
create index housing_student_rooms_type_idx     on housing_student_rooms(unit_type);

create trigger housing_student_rooms_updated_at
  before update on housing_student_rooms
  for each row execute function update_updated_at();

alter table housing_student_rooms enable row level security;

-- Public read so buyers can see inventory; writes go through service-role APIs.
create policy "housing_student_rooms_public_read"
  on housing_student_rooms for select using (true);
