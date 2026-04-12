import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  HousingProperty,
  HousingPropertyWithSpecs,
  ListingType,
} from "@/types/housing";

export interface PropertySearchOptions {
  listing_type?: ListingType;
  area?: string;
  city?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  maxResults?: number;
}

/**
 * Full-text + parametric property search.
 * Falls back to parametric-only if no query is given.
 */
export async function searchProperties(
  query: string,
  opts: PropertySearchOptions = {}
): Promise<HousingProperty[]> {
  const supabase = await createServerSupabaseClient();
  const limit = opts.maxResults ?? 6;

  let q = supabase
    .from("housing_properties")
    .select(
      "id, listing_type, status, title, address, area, city, price, price_period, " +
      "bedrooms, bathrooms, building_size_sqm, plot_size_sqm, description, amenities, " +
      "photos, thumbnail_url, verified, verification_date, listing_source, trust_tier, " +
      "verification_status, verification_summary, trust_public_note, walkthrough_url, " +
      "walkthrough_generated_at, service_charge_amount, service_charge_currency, title_status, " +
      "encumbrance_status, document_custody_status, escrow_enabled, agis_verified_at, " +
      "created_at, updated_at"
    )
    .eq("status", "active")
    .in("trust_tier", ["silver", "gold"])
    .eq("verification_status", "verified")
    .limit(limit);

  // Full-text search when a query is provided
  if (query.trim()) {
    q = q.textSearch("search_vector", query.trim().split(/\s+/).join(" & "), {
      type: "websearch",
    });
  }

  // Parametric filters
  if (opts.listing_type)  q = q.eq("listing_type", opts.listing_type);
  if (opts.area)          q = q.ilike("area", `%${opts.area}%`);
  if (opts.city)          q = q.ilike("city", `%${opts.city}%`);
  if (opts.min_price)     q = q.gte("price", opts.min_price);
  if (opts.max_price)     q = q.lte("price", opts.max_price);
  if (opts.bedrooms != null) q = q.gte("bedrooms", opts.bedrooms);

  q = q.order("verified", { ascending: false }).order("created_at", { ascending: false });

  const { data, error } = await q;

  if (error) {
    console.error("[searchProperties]", error.message);
    return [];
  }

  return (data ?? []) as unknown as HousingProperty[];
}

/**
 * Fetch a single property by ID (active only).
 */
export async function getPropertyById(
  id: string,
  includeSpecs = false
): Promise<HousingPropertyWithSpecs | null> {
  const supabase = await createServerSupabaseClient();

  const selectFields = includeSpecs
    ? "*, housing_property_specs(*)"
    : "*";

  const { data, error } = await supabase
    .from("housing_properties")
    .select(selectFields)
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();

  if (error || !data) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any;

  if (includeSpecs && row.housing_property_specs) {
    return {
      ...row,
      specs: row.housing_property_specs,
    } as unknown as HousingPropertyWithSpecs;
  }

  return row as unknown as HousingPropertyWithSpecs;
}

/**
 * Fetch a property by ID regardless of status (for admin use).
 */
export async function getPropertyByIdAdmin(
  id: string
): Promise<HousingPropertyWithSpecs | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("housing_properties")
    .select("*, housing_property_specs(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any;

  return {
    ...row,
    specs: row.housing_property_specs ?? null,
  } as unknown as HousingPropertyWithSpecs;
}

/**
 * List all properties (admin).
 */
export async function listPropertiesAdmin(status?: string): Promise<HousingProperty[]> {
  const supabase = createAdminClient();

  let q = supabase
    .from("housing_properties")
    .select(
      "id, listing_type, status, title, area, city, price, price_period, " +
      "bedrooms, bathrooms, verified, trust_tier, verification_status, created_at, updated_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (status) q = q.eq("status", status);

  const { data, error } = await q;
  if (error) {
    console.error("[listPropertiesAdmin]", error.message);
    return [];
  }

  return (data ?? []) as unknown as HousingProperty[];
}

/**
 * Create a new property (admin / onboarding pipeline).
 */
export async function createProperty(
  input: Omit<HousingProperty, "id" | "created_at" | "updated_at" | "search_vector">
): Promise<HousingProperty | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("housing_properties")
    .insert(input)
    .select()
    .maybeSingle();

  if (error) {
    console.error("[createProperty]", error.message);
    return null;
  }
  return data as HousingProperty;
}

/**
 * Update a property's status.
 */
export async function updatePropertyStatus(
  id: string,
  status: string
): Promise<boolean> {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("housing_properties")
    .update({ status })
    .eq("id", id);
  return !error;
}

/** Format price for display */
export function formatPrice(property: Pick<HousingProperty, "price" | "price_period">): string {
  const p = property.price.toLocaleString("en-NG");
  switch (property.price_period) {
    case "per_night": return `₦${p}/night`;
    case "per_year":  return `₦${p}/year`;
    case "total":     return `₦${p}`;
  }
}
