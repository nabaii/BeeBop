-- BeeBop Housing — student vertical

-- Extend listing_type enum
alter type listing_type add value if not exists 'student';

-- Campuses (universities / polytechnics / colleges)
create table housing_campuses (
  id               uuid primary key default uuid_generate_v4(),
  name             text not null,
  short_code       text not null unique,
  city             text not null,
  state            text not null,
  address          text,
  lat              double precision,
  lng              double precision,
  term_starts      date[],
  website          text,
  created_at       timestamptz not null default now()
);

create index housing_campuses_city_idx on housing_campuses(city);

-- Student unit metadata (1:1 with a housing property of listing_type='student')
create type student_room_type as enum (
  'self_contained',
  'shared_room',
  'single_room',
  'ensuite',
  'studio'
);

create type student_lease_term as enum (
  'per_semester',
  'per_session',
  'per_year'
);

create table housing_student_units (
  id                uuid primary key default uuid_generate_v4(),
  property_id       uuid not null unique references housing_properties(id) on delete cascade,
  campus_id         uuid not null references housing_campuses(id) on delete restrict,
  room_type         student_room_type not null,
  lease_term        student_lease_term not null default 'per_session',
  occupancy         integer not null default 1 check (occupancy between 1 and 8),
  beds_available    integer not null default 1,
  distance_to_gate_m integer,
  furnished         boolean not null default false,
  meals_included    boolean not null default false,
  gender_policy     text check (gender_policy in ('male', 'female', 'mixed')),
  curfew            text,
  included_utilities text[],
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index housing_student_units_campus_idx on housing_student_units(campus_id);
create index housing_student_units_property_idx on housing_student_units(property_id);

create trigger housing_student_units_updated_at
  before update on housing_student_units
  for each row execute function update_updated_at();

-- Roommate-matching profiles (anon-session backed at first, link to profile later)
create type roommate_sleep_schedule as enum ('early_bird', 'night_owl', 'flexible');
create type roommate_cleanliness as enum ('very_tidy', 'tidy', 'relaxed');

create table housing_roommate_profiles (
  id                uuid primary key default uuid_generate_v4(),
  anon_session_id   text,
  buyer_id          uuid references profiles(id) on delete cascade,
  campus_id         uuid not null references housing_campuses(id) on delete cascade,
  display_name      text not null,
  gender            text check (gender in ('male', 'female', 'other')),
  year_of_study     integer,
  course            text,
  budget_max        numeric(14, 2),
  sleep_schedule    roommate_sleep_schedule,
  cleanliness       roommate_cleanliness,
  smoker            boolean not null default false,
  interests         text[],
  bio               text,
  contact_phone     text,
  contact_email     text,
  published         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index housing_roommate_campus_idx on housing_roommate_profiles(campus_id, published);
create index housing_roommate_session_idx
  on housing_roommate_profiles(anon_session_id) where anon_session_id is not null;

create trigger housing_roommate_profiles_updated_at
  before update on housing_roommate_profiles
  for each row execute function update_updated_at();

alter table housing_campuses enable row level security;
alter table housing_student_units enable row level security;
alter table housing_roommate_profiles enable row level security;

-- Campuses + student units: publicly readable
create policy "housing_campuses_public_read"
  on housing_campuses for select using (true);

create policy "housing_student_units_public_read"
  on housing_student_units for select using (true);

-- Roommate profiles: only published ones are public
create policy "housing_roommate_public_read"
  on housing_roommate_profiles for select using (published = true);

-- Seed a handful of Nigerian campuses
insert into housing_campuses (name, short_code, city, state, address) values
  ('University of Lagos', 'UNILAG', 'Lagos', 'Lagos', 'Akoka, Yaba, Lagos'),
  ('University of Ibadan', 'UI', 'Ibadan', 'Oyo', 'Agbowo, Ibadan'),
  ('Covenant University', 'CU', 'Ota', 'Ogun', 'Km 10 Idiroko Rd, Canaan Land'),
  ('University of Abuja', 'UniAbuja', 'Abuja', 'FCT', 'Giri, Abuja'),
  ('Ahmadu Bello University', 'ABU', 'Zaria', 'Kaduna', 'Samaru, Zaria'),
  ('Obafemi Awolowo University', 'OAU', 'Ile-Ife', 'Osun', 'Ile-Ife, Osun State');
