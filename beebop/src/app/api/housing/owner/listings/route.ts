import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/housing/owners";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import type { ListingType, PricePeriod, PropertyPhoto } from "@/types/housing";

// GET: list listings belonging to the signed-in owner
export async function GET() {
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("housing_properties")
    .select("*")
    .eq("owner_id", res.owner.userId)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ listings: data ?? [] });
}

// POST: create draft listing owned by the caller
export async function POST(request: Request) {
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const body = await request.json().catch(() => ({}));

  const listing_type = body.listing_type as ListingType | undefined;
  const title = String(body.title ?? "").trim();
  const address = String(body.address ?? "").trim();
  const area = String(body.area ?? "").trim();
  const city = String(body.city ?? "Abuja").trim();
  const price = Number(body.price);
  const price_period = body.price_period as PricePeriod | undefined;
  const bedrooms = Number(body.bedrooms ?? 0);
  const bathrooms = Number(body.bathrooms ?? 0);

  const missing: string[] = [];
  if (!listing_type) missing.push("listing_type");
  if (!title) missing.push("title");
  if (!address) missing.push("address");
  if (!area) missing.push("area");
  if (!price_period) missing.push("price_period");
  // Student listings price per room/bed, so 0 is valid at the property level.
  if (listing_type !== "student" && !(price > 0)) missing.push("price");

  if (missing.length) {
    return NextResponse.json(
      {
        error: `Missing required field${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`,
        missing,
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("housing_properties")
    .insert({
      owner_id: res.owner.userId,
      listing_type,
      title,
      address,
      area,
      city,
      price,
      price_period,
      bedrooms,
      bathrooms,
      building_size_sqm: body.building_size_sqm ?? null,
      plot_size_sqm: body.plot_size_sqm ?? null,
      description: body.description ?? null,
      amenities: Array.isArray(body.amenities) ? body.amenities : null,
      photos: Array.isArray(body.photos) ? (body.photos as PropertyPhoto[]) : [],
      thumbnail_url: body.thumbnail_url ?? null,
      service_charge_amount: body.service_charge_amount ?? null,
      knowledge_document: body.knowledge_document ?? null,
      // trust/status/listing_source fields are overridden by the owner-guard trigger
      status: "draft",
      verified: false,
    })
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create" },
      { status: 500 }
    );
  }

  return NextResponse.json({ listing: data }, { status: 201 });
}
