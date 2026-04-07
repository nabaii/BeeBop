# BeeBop — Developer Guide

Two conversational marketplaces for Nigeria, sharing one Next.js + Supabase codebase.

- **BeeBop Foods** (`/chat`) — Bulk food commodities from Nigerian farms
- **BeeBop Housing** (`/housing`) — Verified real estate: shortlets, sales, and rentals

Built with Next.js, Supabase, and OpenAI.

## Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project
- An [OpenAI](https://platform.openai.com) API key (GPT-4o access)
- Optional: [Paystack](https://paystack.com) account, [Termii](https://termii.com) account, [Twilio](https://twilio.com) account

## Local setup

```bash
# 1. Install dependencies
npm install

# 2. Copy and fill in environment variables
cp .env.local.example .env.local
# Edit .env.local with your keys (see comments in the file)

# 3. Run Supabase migrations (in order)
# Open Supabase dashboard → SQL Editor and run each file:
#   supabase/migrations/20260329000001_initial_schema.sql
#   supabase/migrations/20260329000002_farmers_and_sourcing.sql
#   supabase/migrations/20260329000003_delivery_and_notifications.sql

# 4. Seed product catalog and farmer profiles
#   supabase/seed.sql  (run in Supabase SQL Editor)

# 5. Start the dev server
npm run dev
# → http://localhost:3000  (unified chat-first interface)
# → http://localhost:3000/admin  (ops panel, requires ADMIN_SECRET)
```

## Project structure

```
src/
├── app/
│   ├── page.tsx                    # Unified chat-first interface (Foods + Housing via sidebar mode)
│   ├── chat/                       # BeeBop Foods standalone chat (legacy, still works)
│   ├── admin/                      # Foods ops panel
│   ├── payments/verify/            # Foods payment confirm
│   ├── housing/                    # BeeBop Housing section
│   │   ├── page.tsx                # Housing home (featured listings)
│   │   ├── search/                 # Conversational property search
│   │   ├── property/[id]/          # Per-property chat
│   │   ├── payments/verify/        # Housing booking confirm
│   │   └── admin/                  # Housing admin (properties + bookings)
│   └── api/
│       ├── chat/                   # Foods LLM endpoint
│       ├── admin/                  # Foods admin APIs
│       ├── payments/               # Foods Paystack
│       └── housing/
│           ├── search/             # Housing NL search endpoint
│           ├── property-chat/      # Per-property AI chat endpoint
│           ├── properties/         # Property CRUD
│           ├── bookings/           # Booking + availability
│           └── payments/           # Housing Paystack verify + webhook
├── components/
│   ├── UnifiedSidebar.tsx          # Retractable sidebar (Foods/Housing mode, conversation history)
│   ├── chat/                       # Foods: Sidebar, ChatPanel, MessageBubble, etc.
│   ├── admin/                      # Foods: StatusBadge, StatusUpdater
│   └── housing/                    # Housing: PropertyCard, HousingMessageBubble, etc.
├── lib/
│   ├── llm/                        # Foods: tools.ts, system-prompt.ts, handlers.ts
│   ├── housing/
│   │   ├── properties.ts           # searchProperties, getPropertyById, formatPrice
│   │   ├── bookings.ts             # checkAvailability, createBooking, confirmBooking
│   │   ├── knowledge.ts            # buildKnowledgeDocument (specs → AI prose)
│   │   └── llm/                    # search + property tools, prompts, handlers
│   ├── payments/                   # paystack.ts (shared)
│   ├── notifications/              # termii.ts, whatsapp.ts, index.ts
│   └── supabase/                   # client.ts, server.ts, admin.ts
└── types/
    ├── index.ts                    # Foods types
    └── housing.ts                  # Housing types
supabase/
├── migrations/
│   ├── 20260329000001_initial_schema.sql       # Foods schema
│   ├── 20260329000002_farmers_and_sourcing.sql
│   └── 20260407000001_housing_schema.sql       # Housing schema
├── seed.sql                        # Foods: commodities + farmers
└── seed_housing.sql                # Housing: 8 Abuja properties
```

## Housing setup

Run after the Foods migrations:
```bash
# 1. Run housing schema migration in Supabase SQL Editor:
#   supabase/migrations/20260407000001_housing_schema.sql

# 2. Seed sample Abuja properties:
#   supabase/seed_housing.sql
```

### Chat-first unified interface (`/`)

The root page is a ChatGPT-style unified chat interface:
- **Retractable sidebar** (dark, left side) with Foods/Housing mode selector + conversation history
- **Chat area** (center) — welcome screen with textbox + suggestion chips, then messages
- Mode determines which API receives messages: Foods → `/api/chat`, Housing → `/api/housing/search`
- Housing search results render as inline property cards; clicking opens `/housing/property/[id]`

### Housing user flows

**Property discovery (search):**
1. User selects Housing mode in sidebar (or goes to `/housing/search` directly)
2. POST `/api/housing/search` → GPT-4o calls `search_properties` → Elasticsearch-style DB search
3. API returns `{ reply, properties[] }` — reply shown as text, properties rendered as cards
4. User clicks property card → `/housing/property/[id]`

**Property chat:**
1. Page loads property with specs via `GET /api/housing/properties/[id]`
2. User sends message → POST `/api/housing/property-chat` with `property_id`
3. AI has full property knowledge document injected in system prompt
4. For shortlets: AI calls `check_availability` then `initiate_booking` → Paystack link
5. For sales/rent: AI calls `request_site_visit` → stored in `housing_visit_requests`

**Booking payment:**
1. Paystack redirect → `/housing/payments/verify?reference=BBH-XXX`
2. `GET /api/housing/payments/verify` → verifies with Paystack → confirms booking in DB

**Housing admin (`/housing/admin`):**
- Same `ADMIN_SECRET` cookie as Foods admin
- List/filter properties by status
- Add new property (with AI knowledge document)
- View all bookings and revenue

---

## Key flows

**Buyer ordering (chat):**
1. Buyer types message → POST /api/chat
2. GPT-4o calls tools: search_products → check_availability → add_to_cart → place_order
3. place_order creates DB record + Paystack transaction → returns payment_url
4. Buyer clicks Pay Now → Paystack → redirect to /payments/verify
5. Verification confirms order → triggers sourcing split → sends SMS/WhatsApp

**Ops workflow (admin panel):**
1. Login at /admin with ADMIN_SECRET
2. View all orders, filter by status
3. Open order → see items, sourcing split, customer contact
4. Update status → buyer receives SMS + WhatsApp notification

**Notification events:**
- `confirmed` — sent automatically after payment
- `sourcing`, `in_transit`, `delivered`, `cancelled` — sent when ops updates status

## Deployment (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# Project → Settings → Environment Variables
# (copy all keys from .env.local.example)

# Register Paystack webhook:
# Paystack dashboard → Settings → Webhooks
# URL: https://your-app.vercel.app/api/payments/webhook
```

## Post-MVP roadmap

See `session.md.pdf` for the full post-MVP feature list:
- Farmer self-service portal
- Automated supply matching
- Live GPS delivery tracking
- Buyer accounts + order history
- Dynamic/seasonal pricing engine
- WhatsApp-native ordering (no website needed)
- Mobile app (React Native)
