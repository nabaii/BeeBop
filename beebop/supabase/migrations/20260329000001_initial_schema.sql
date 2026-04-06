-- ─────────────────────────────────────────────────────────────────────────────
-- BeeBop — Initial Schema
-- ─────────────────────────────────────────────────────────────────────────────

-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists pg_trgm;

-- ─── Enums ────────────────────────────────────────────────────────────────────

create type unit_type as enum ('kg', 'crate', 'bag', 'litre', 'piece', 'bunch');
create type business_type as enum ('restaurant', 'hotel', 'vendor', 'other');
create type order_status as enum (
  'pending_payment',
  'confirmed',
  'sourcing',
  'in_transit',
  'delivered',
  'cancelled'
);

-- ─── Products ─────────────────────────────────────────────────────────────────

create table products (
  id                    uuid primary key default uuid_generate_v4(),
  name                  text not null,
  category              text not null,
  unit                  unit_type not null,
  price_per_unit        numeric(10, 2) not null check (price_per_unit > 0),
  minimum_order_quantity numeric(10, 2) not null default 1 check (minimum_order_quantity > 0),
  stock_level           numeric(10, 2) not null default 0 check (stock_level >= 0),
  is_available          boolean not null default true,
  is_seasonal           boolean not null default false,
  season_start_month    int check (season_start_month between 1 and 12),
  season_end_month      int check (season_end_month between 1 and 12),
  image_url             text,
  description           text,
  -- Generated full-text search column (name weighted highest)
  search_vector         tsvector generated always as (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(category, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) stored,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- Indexes
create index products_search_idx      on products using gin(search_vector);
create index products_name_trgm_idx   on products using gin(name gin_trgm_ops);
create index products_category_idx    on products(category);
create index products_available_idx   on products(is_available) where is_available = true;

-- ─── Profiles ─────────────────────────────────────────────────────────────────

create table profiles (
  id               uuid primary key references auth.users on delete cascade,
  email            text not null,
  full_name        text not null default '',
  business_name    text,
  business_type    business_type,
  phone            text,
  delivery_address text,
  created_at       timestamptz not null default now()
);

-- ─── Orders ───────────────────────────────────────────────────────────────────

create table orders (
  id                 uuid primary key default uuid_generate_v4(),
  user_id            uuid not null references profiles(id) on delete restrict,
  items              jsonb not null default '[]',
  total_amount       numeric(12, 2) not null check (total_amount >= 0),
  status             order_status not null default 'pending_payment',
  delivery_address   text not null,
  delivery_date      date,
  payment_reference  text unique,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index orders_user_idx   on orders(user_id);
create index orders_status_idx on orders(status);

-- ─── Conversations ────────────────────────────────────────────────────────────

create table conversations (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references profiles(id) on delete cascade,
  title      text,
  cart       jsonb not null default '{"items":[],"total":0,"item_count":0}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_user_idx on conversations(user_id);

-- ─── Messages ─────────────────────────────────────────────────────────────────

create table messages (
  id              uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role            text not null check (role in ('user', 'assistant', 'tool')),
  content         text not null,
  tool_call_id    text,
  tool_name       text,
  created_at      timestamptz not null default now()
);

create index messages_conversation_idx on messages(conversation_id, created_at);

-- ─── Triggers: updated_at ─────────────────────────────────────────────────────

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger products_updated_at
  before update on products
  for each row execute function update_updated_at();

create trigger orders_updated_at
  before update on orders
  for each row execute function update_updated_at();

create trigger conversations_updated_at
  before update on conversations
  for each row execute function update_updated_at();

-- ─── Trigger: auto-create profile on sign-up ─────────────────────────────────

create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─── RLS ──────────────────────────────────────────────────────────────────────

alter table products      enable row level security;
alter table profiles      enable row level security;
alter table orders        enable row level security;
alter table conversations enable row level security;
alter table messages      enable row level security;

-- Products: anyone can read; only service_role can write
create policy "products_public_read"
  on products for select
  using (true);

-- Profiles: users manage only their own row
create policy "profiles_own_read"
  on profiles for select
  using (auth.uid() = id);

create policy "profiles_own_update"
  on profiles for update
  using (auth.uid() = id);

-- Orders: users see only their own orders
create policy "orders_own_read"
  on orders for select
  using (auth.uid() = user_id);

create policy "orders_own_insert"
  on orders for insert
  with check (auth.uid() = user_id);

-- Conversations: users manage only their own
create policy "conversations_own_all"
  on conversations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Messages: users access only messages in their own conversations
create policy "messages_own_all"
  on messages for all
  using (
    exists (
      select 1 from conversations
      where conversations.id = messages.conversation_id
        and conversations.user_id = auth.uid()
    )
  );
