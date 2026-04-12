# BeeBop Housing Auth, Security, and Trust Model

This document describes the admin-session security model and the housing trust schema introduced in `20260412000001_housing_auth_and_trust_model.sql`.

## 1. Admin auth and route security

BeeBop still uses a single shared admin secret (`ADMIN_SECRET`) for internal operations access, but the runtime model is now safer than the original raw-cookie approach.

### What changed

- The old `admin_token=<ADMIN_SECRET>` cookie has been replaced with a signed session cookie: `bbp_admin_session`.
- The session is HMAC-signed, scoped to admin use, and expires after 8 hours.
- Both public admin surfaces now use the same session flow:
  - `/admin/*`
  - `/housing/admin/*`
- Sensitive API routes now enforce the same admin session server-side instead of relying only on page middleware.

### Files

- `src/lib/admin-session.ts`
- `src/lib/admin-auth.ts`
- `src/app/api/admin/auth/route.ts`
- `src/middleware.ts`
- `src/app/api/admin/orders/*`
- `src/app/api/housing/properties/route.ts`

### Security behavior

- Login:
  - `POST /api/admin/auth`
  - validates `password` against `ADMIN_SECRET`
  - issues a signed `bbp_admin_session` cookie
- Logout:
  - `DELETE /api/admin/auth` or the server-action logout buttons
  - clears the signed session cookie
- Middleware:
  - verifies the signed cookie before allowing access to admin pages
- API guards:
  - `requireAdminApiSession(request)` rejects unauthorized calls with `401`

### Why this matters

Before this change, anyone who could guess the cookie name and set the raw secret value locally could impersonate an admin session. Now the browser only receives a signed token, not the secret itself.

## 2. Public vs service-role data access

Public housing reads now use the normal server-side Supabase client instead of the service-role client for:

- property search
- property detail fetches

That means public discovery paths now respect RLS instead of bypassing it.

Service-role access remains appropriate for:

- bookings
- payment verification
- admin-only listings operations
- internal ops workflows

## 3. Trust model overview

The old trust model was effectively:

- `verified: boolean`
- `verification_date`
- free-text `knowledge_document`

That was too thin for BeeBop's intended trust engine. The new schema introduces:

- explicit trust tiers
- verification lifecycle state
- per-check audit records
- document custody records
- trust-event history
- title and encumbrance status fields

## 4. Trust tiers

BeeBop now models trust with `housing_trust_tier`:

- `bronze`
  - self-serve or unverified submission
  - low-trust listing state
- `silver`
  - BeeBop has physically verified the property
  - intended for site visit, beacon/structure checks, utilities audit, walkthrough capture
- `gold`
  - intended for title-cleared, escrow-ready listings
  - implies strong verification, document custody, and escrow enablement

The main property row also stores:

- `verification_status`
- `verification_summary`
- `trust_public_note`
- `last_verified_at`
- `walkthrough_url`
- `service_charge_amount`
- `title_status`
- `encumbrance_status`
- `document_custody_status`
- `escrow_enabled`
- `agis_verified_at`

## 5. New tables

### `housing_verification_cases`

Represents an end-to-end verification workflow for a property.

Key fields:

- `property_id`
- `target_tier`
- `status`
- `requested_by`
- `assigned_to`
- `started_at`
- `completed_at`
- `summary`
- `internal_notes`

Use this table to track the current or past verification run for a listing.

### `housing_verification_checks`

Represents the atomic checks performed inside a verification case.

Examples:

- landlord identity
- property visit
- beacon validation
- walkthrough capture
- AGIS search
- encumbrance check
- document custody

Each row records status, operator, evidence URLs, and findings.

### `housing_property_documents`

Represents document custody and escrow-related intake for a property.

Examples:

- Certificate of Occupancy
- Deed of Assignment
- Survey Plan
- Service Charge Schedule

This is the core table for "BeeBop physically holds the documents" style flows.

### `housing_trust_events`

Append-only trust audit history.

Examples:

- listing submitted
- verification started
- tier changed
- walkthrough published
- title cleared
- documents received
- escrow enabled

Use this table for internal operations timelines and user-facing trust history later.

## 6. Sync behavior on `housing_properties`

The migration adds a trigger function: `sync_housing_property_trust_fields()`.

It keeps legacy and new trust fields aligned by:

- deriving `verified` from `trust_tier` / `verification_status`
- setting `verification_date` when a property becomes verified
- promoting `bronze + verified` into `silver`
- enforcing `gold => verified + escrow_enabled`
- defaulting sale-listing custody status when escrow is enabled

This lets older code keep working while the product moves toward the richer trust schema.

## 7. Backfill behavior

Existing properties are backfilled into sensible defaults:

- verified shortlets/rentals become mostly `silver`
- verified sale listings whose knowledge docs mention escrow are upgraded to `gold`
- unverified listings become `bronze`
- initial trust events are inserted for every existing property

This keeps the current demo/seed dataset usable immediately after migration.

## 8. Operational guidance

Recommended workflow for a newly submitted listing:

1. Create listing in `housing_properties`.
2. Leave it at `bronze` / `unverified`.
3. Create a `housing_verification_cases` row with target tier `silver` or `gold`.
4. Track each verification task in `housing_verification_checks`.
5. Store escrow/title docs in `housing_property_documents`.
6. Append milestones to `housing_trust_events`.
7. Promote the property row to `silver` or `gold` when the case closes successfully.

## 9. What this does not do yet

This change lays the foundation, but it does not yet build the full operations UI. Still outstanding:

- surveyor assignment UI
- AGIS integration jobs
- document upload/storage pipeline
- trust-tier badges across the public housing UI
- escrow payout/release operations UI
- role-based multi-user admin accounts

## 10. Running it

Apply the migration using your normal Supabase workflow, for example:

```bash
supabase db push
```

Then verify:

- admin login still works for both `/admin/login` and `/housing/admin/login`
- unauthorized calls to admin APIs return `401`
- public housing search still works
- existing seeded properties now have trust fields populated
