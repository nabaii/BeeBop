-- BeeBop Housing — conversation persistence + lead CRM

create type housing_conversation_mode as enum ('search', 'property');
create type housing_lead_status as enum (
  'new',
  'qualifying',
  'hot',
  'booked',
  'cold',
  'closed'
);

create table housing_conversations (
  id               uuid primary key default uuid_generate_v4(),
  anon_session_id  text not null,
  mode             housing_conversation_mode not null,
  property_id      uuid references housing_properties(id) on delete set null,
  buyer_id         uuid references profiles(id) on delete set null,
  title            text,
  last_message_at  timestamptz not null default now(),
  message_count    integer not null default 0,
  -- Captured lead fields (progressively filled as the AI extracts them)
  lead_name        text,
  lead_email       text,
  lead_phone       text,
  lead_intent      text,
  lead_status      housing_lead_status not null default 'new',
  lead_owner       uuid references profiles(id) on delete set null,
  lead_notes       text,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index housing_conversations_session_idx
  on housing_conversations(anon_session_id, last_message_at desc);
create index housing_conversations_property_idx
  on housing_conversations(property_id) where property_id is not null;
create index housing_conversations_status_idx on housing_conversations(lead_status);
create index housing_conversations_last_msg_idx
  on housing_conversations(last_message_at desc);

create trigger housing_conversations_updated_at
  before update on housing_conversations
  for each row execute function update_updated_at();

create table housing_conversation_messages (
  id               uuid primary key default uuid_generate_v4(),
  conversation_id  uuid not null references housing_conversations(id) on delete cascade,
  role             text not null check (role in ('user', 'assistant', 'system')),
  content          text not null,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);

create index housing_conv_messages_conv_idx
  on housing_conversation_messages(conversation_id, created_at asc);

-- Saved searches (for the chat-first sidebar history + alerts)
create table housing_saved_searches (
  id               uuid primary key default uuid_generate_v4(),
  anon_session_id  text,
  buyer_id         uuid references profiles(id) on delete cascade,
  label            text not null,
  query            text not null,
  filters          jsonb not null default '{}'::jsonb,
  notify_phone     text,
  notify_email     text,
  created_at       timestamptz not null default now()
);

create index housing_saved_searches_session_idx
  on housing_saved_searches(anon_session_id) where anon_session_id is not null;
create index housing_saved_searches_buyer_idx
  on housing_saved_searches(buyer_id) where buyer_id is not null;

alter table housing_conversations enable row level security;
alter table housing_conversation_messages enable row level security;
alter table housing_saved_searches enable row level security;

-- Buyers may read their own (once signed in and linked)
create policy "housing_conv_buyer_read"
  on housing_conversations for select
  using (auth.uid() is not null and buyer_id = auth.uid());

create policy "housing_conv_messages_buyer_read"
  on housing_conversation_messages for select
  using (
    auth.uid() is not null
    and exists (
      select 1 from housing_conversations c
      where c.id = housing_conversation_messages.conversation_id
        and c.buyer_id = auth.uid()
    )
  );

create policy "housing_saved_searches_buyer_read"
  on housing_saved_searches for select
  using (auth.uid() is not null and buyer_id = auth.uid());
