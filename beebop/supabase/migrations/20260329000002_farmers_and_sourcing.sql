-- ─────────────────────────────────────────────────────────────────────────────
-- BeeBop — Farmers, Sourcing & Payment Tables
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Farmers ──────────────────────────────────────────────────────────────────

create table farmers (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,          -- farm/business name
  contact_name text not null,
  phone        text not null,
  email        text,
  state        text not null,          -- Nigerian state (e.g. 'Kaduna')
  lga          text,                   -- Local Government Area
  is_active    boolean not null default true,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index farmers_state_idx    on farmers(state);
create index farmers_active_idx   on farmers(is_active) where is_active = true;

create trigger farmers_updated_at
  before update on farmers
  for each row execute function update_updated_at();

-- ─── Farmer Products (capacity per product) ───────────────────────────────────

create table farmer_products (
  id                 uuid primary key default uuid_generate_v4(),
  farmer_id          uuid not null references farmers(id) on delete cascade,
  product_id         uuid not null references products(id) on delete cascade,
  available_quantity numeric(10, 2) not null default 0 check (available_quantity >= 0),
  price_per_unit     numeric(10, 2) not null check (price_per_unit > 0),
  lead_time_days     int not null default 2 check (lead_time_days >= 0),
  is_available       boolean not null default true,
  notes              text,
  updated_at         timestamptz not null default now(),
  unique (farmer_id, product_id)
);

create index farmer_products_product_idx on farmer_products(product_id);
create index farmer_products_available_idx on farmer_products(product_id, is_available)
  where is_available = true;

create trigger farmer_products_updated_at
  before update on farmer_products
  for each row execute function update_updated_at();

-- ─── Order Sourcing (suggested farmer splits per order) ───────────────────────

create table order_sourcing (
  id               uuid primary key default uuid_generate_v4(),
  order_id         uuid not null references orders(id) on delete cascade,
  suggested_splits jsonb not null default '[]',
  -- Each split item: { product_id, product_name, quantity, unit,
  --                    assignments: [{ farmer_id, farmer_name, quantity, price_per_unit }] }
  status           text not null default 'pending'
                     check (status in ('pending', 'approved', 'rejected')),
  approved_by      text,
  approved_at      timestamptz,
  notes            text,
  created_at       timestamptz not null default now()
);

create index order_sourcing_order_idx  on order_sourcing(order_id);
create index order_sourcing_status_idx on order_sourcing(status) where status = 'pending';

-- ─── Alter orders: add payment_reference + sourcing columns ───────────────────
-- (payment_reference already exists from migration 001; adding paid_at)

alter table orders
  add column if not exists paid_at timestamptz,
  add column if not exists receipt_sent boolean not null default false;

-- ─── RLS ──────────────────────────────────────────────────────────────────────

alter table farmers        enable row level security;
alter table farmer_products enable row level security;
alter table order_sourcing  enable row level security;

-- Farmers and farmer_products: read-only for authenticated users; ops via service role
create policy "farmers_auth_read"
  on farmers for select
  using (auth.role() = 'authenticated');

create policy "farmer_products_auth_read"
  on farmer_products for select
  using (auth.role() = 'authenticated');

-- Order sourcing: users can read sourcing for their own orders
create policy "order_sourcing_own_read"
  on order_sourcing for select
  using (
    exists (
      select 1 from orders
      where orders.id = order_sourcing.order_id
        and orders.user_id = auth.uid()
    )
  );

-- ─── Seed: Initial farmer profiles ────────────────────────────────────────────

insert into farmers (name, contact_name, phone, state, lga, notes) values
  ('Plateau Fresh Farms',   'Musa Ibrahim',     '08012345001', 'Plateau',  'Jos North',     'Specialises in tomatoes and vegetables from Jos'),
  ('Kebbi Onion Cooperative','Aliyu Bello',      '08012345002', 'Kebbi',    'Argungu',       'Main onion supplier — large volume capacity'),
  ('Benue Yam Farms',        'Sunday Terhemba',  '08012345003', 'Benue',    'Makurdi',       'Premium yam and cassava. Harvest Aug–Dec'),
  ('Ogun Cassava Hub',       'Taiwo Adeyemi',    '08012345004', 'Ogun',     'Abeokuta South','Garri and cassava flour. Year-round supply'),
  ('Kaduna Grains Co.',      'Haruna Suleiman',  '08012345005', 'Kaduna',   'Zaria',         'Rice, beans, and grains in bulk bags'),
  ('Cross River Palm Oil',   'Effiong Bassey',   '08012345006', 'Cross River','Calabar South','Red palm oil kegs and palm kernel'),
  ('Oyo Poultry Group',      'Adebayo Olatunji', '08012345007', 'Oyo',      'Ibadan North',  'Broiler chicken — 500kg+ weekly capacity'),
  ('Lagos Fish Market',      'Chukwuemeka Obi',  '08012345008', 'Lagos',    'Ojo',           'Fresh catfish and Titus fish. Daily supply');
