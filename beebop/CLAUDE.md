# BeeBop — Developer Guide

Conversational marketplace for bulk food commodities in Nigeria.
LLM-powered chat is the storefront. Built with Next.js, Supabase, and OpenAI.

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
# → http://localhost:3000  (redirects to /chat)
# → http://localhost:3000/admin  (ops panel, requires ADMIN_SECRET)
```

## Project structure

```
src/
├── app/
│   ├── chat/              # Buyer chat interface
│   ├── admin/             # Ops panel (order management)
│   ├── payments/verify/   # Post-payment confirmation page
│   └── api/
│       ├── chat/          # LLM agentic loop endpoint
│       ├── admin/         # Admin CRUD + status update APIs
│       └── payments/      # Paystack verify + webhook
├── components/
│   ├── chat/              # Sidebar, ChatPanel, MessageBubble, ChatInput, PaymentPrompt
│   └── admin/             # StatusBadge, StatusUpdater
├── lib/
│   ├── llm/               # tools.ts, system-prompt.ts, handlers.ts
│   ├── payments/          # paystack.ts
│   ├── notifications/     # termii.ts, whatsapp.ts, index.ts
│   ├── supabase/          # client.ts, server.ts, admin.ts
│   ├── products.ts        # searchProducts, checkAvailability, getProductById
│   ├── sourcing.ts        # suggestOrderSplit (multi-farmer greedy algorithm)
│   └── receipts.ts        # generateReceiptText, generateReceiptSummary
└── types/index.ts         # All shared TypeScript types
supabase/
├── migrations/            # Run these in order in Supabase SQL Editor
└── seed.sql               # 52 Nigerian food commodities + 8 farmer profiles
```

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
