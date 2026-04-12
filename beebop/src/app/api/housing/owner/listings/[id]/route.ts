import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/housing/owners";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";

const EDITABLE_KEYS = [
  "title",
  "address",
  "area",
  "city",
  "price",
  "price_period",
  "bedrooms",
  "bathrooms",
  "building_size_sqm",
  "plot_size_sqm",
  "description",
  "amenities",
  "photos",
  "thumbnail_url",
  "service_charge_amount",
  "service_charge_currency",
  "knowledge_document",
  "listing_type",
] as const;

type EditableKey = (typeof EDITABLE_KEYS)[number];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("housing_properties")
    .select("*, housing_property_specs(*)")
    .eq("id", id)
    .eq("owner_id", res.owner.userId)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ listing: data });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const body = await request.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};

  for (const key of EDITABLE_KEYS) {
    if (key in body) patch[key] = body[key as EditableKey];
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No editable fields in body" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("housing_properties")
    .update(patch)
    .eq("id", id)
    .eq("owner_id", res.owner.userId)
    .select()
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ listing: data });
}
