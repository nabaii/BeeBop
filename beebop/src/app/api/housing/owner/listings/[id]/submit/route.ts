import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/housing/owners";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { HousingProperty, TrustTier } from "@/types/housing";

// POST /api/housing/owner/listings/[id]/submit
// Owner requests BeeBop verification. Default target tier = silver.
// For sale listings, owners may request gold (triggers title/custody workflow).
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const body = await request.json().catch(() => ({}));
  const rawTier = String(body.target_tier ?? "silver") as TrustTier;
  const target_tier: TrustTier = rawTier === "gold" || rawTier === "silver" ? rawTier : "silver";

  // Verify ownership via anon client (RLS-scoped)
  const supabase = await createServerSupabaseClient();
  const { data: listing, error: fetchErr } = await supabase
    .from("housing_properties")
    .select("id, owner_id, title, address, photos, listing_type, verification_status")
    .eq("id", id)
    .eq("owner_id", res.owner.userId)
    .maybeSingle();

  if (fetchErr || !listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const l = listing as Pick<
    HousingProperty,
    "id" | "title" | "address" | "photos" | "listing_type" | "verification_status"
  > & { owner_id: string };

  // Basic readiness gate
  const missing: string[] = [];
  if (!l.title?.trim()) missing.push("title");
  if (!l.address?.trim()) missing.push("address");
  if (!Array.isArray(l.photos) || l.photos.length === 0) missing.push("at least one photo");

  if (missing.length) {
    return NextResponse.json(
      { error: `Listing is incomplete. Add ${missing.join(", ")} before submitting.` },
      { status: 400 }
    );
  }

  if (target_tier === "gold" && l.listing_type !== "sale") {
    return NextResponse.json(
      { error: "Gold tier is reserved for sale listings (title + custody)." },
      { status: 400 }
    );
  }

  if (l.verification_status === "pending" || l.verification_status === "in_review") {
    return NextResponse.json(
      { error: "A verification case is already open for this listing." },
      { status: 409 }
    );
  }

  const admin = createAdminClient();

  const { data: caseRow, error: caseErr } = await admin
    .from("housing_verification_cases")
    .insert({
      property_id: l.id,
      target_tier,
      status: "pending",
      requested_by: res.owner.userId,
      summary: `Owner-submitted request to reach ${target_tier}.`,
    })
    .select()
    .maybeSingle();

  if (caseErr || !caseRow) {
    return NextResponse.json(
      { error: caseErr?.message ?? "Failed to create verification case" },
      { status: 500 }
    );
  }

  const { error: updateErr } = await admin
    .from("housing_properties")
    .update({ verification_status: "pending" })
    .eq("id", l.id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  await admin.from("housing_trust_events").insert({
    property_id: l.id,
    verification_case_id: caseRow.id,
    event_type: "verification_requested",
    actor_id: res.owner.userId,
    public_note: `Owner requested BeeBop ${target_tier} verification.`,
    metadata: { target_tier },
  });

  return NextResponse.json({ case: caseRow });
}
