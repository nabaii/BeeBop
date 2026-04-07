import { searchProperties, getPropertyById, formatPrice } from "@/lib/housing/properties";
import type {
  HousingProperty,
  SearchPropertiesArgs,
  GetPropertyDetailsArgs,
} from "@/types/housing";

export interface SearchToolResult {
  data: unknown;
  properties?: HousingProperty[];
}

// ─── search_properties ────────────────────────────────────────────────────────

export async function handleSearchProperties(
  args: SearchPropertiesArgs
): Promise<SearchToolResult> {
  const properties = await searchProperties(args.query, {
    listing_type: args.listing_type,
    area: args.area,
    city: args.city,
    min_price: args.min_price,
    max_price: args.max_price,
    bedrooms: args.bedrooms,
    maxResults: args.max_results ?? 5,
  });

  if (properties.length === 0) {
    return {
      data: {
        found: false,
        message: `No verified properties found matching "${args.query}".`,
        suggestion: "Try broadening your search — a different area, higher budget, or fewer bedrooms.",
      },
    };
  }

  return {
    data: {
      found: true,
      count: properties.length,
      properties: properties.map(formatPropertySummary),
    },
    properties,
  };
}

// ─── get_property_details ─────────────────────────────────────────────────────

export async function handleGetPropertyDetails(
  args: GetPropertyDetailsArgs
): Promise<SearchToolResult> {
  const property = await getPropertyById(args.property_id, true);

  if (!property) {
    return {
      data: { found: false, message: "Property not found." },
    };
  }

  return {
    data: {
      found: true,
      property: {
        id: property.id,
        title: property.title,
        listing_type: property.listing_type,
        area: property.area,
        city: property.city,
        price: formatPrice(property),
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        building_size_sqm: property.building_size_sqm,
        plot_size_sqm: property.plot_size_sqm,
        description: property.description,
        amenities: property.amenities,
        verified: property.verified,
        specs_summary: property.specs
          ? summariseSpecs(property.specs)
          : "Detailed specs not available.",
      },
    },
    properties: [property],
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPropertySummary(p: HousingProperty) {
  return {
    id: p.id,
    title: p.title,
    listing_type: p.listing_type,
    area: p.area,
    city: p.city,
    price: formatPrice(p),
    price_raw: p.price,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    building_size_sqm: p.building_size_sqm,
    plot_size_sqm: p.plot_size_sqm,
    description: p.description,
    amenities: p.amenities,
    verified: p.verified,
    thumbnail_url: p.thumbnail_url,
  };
}

function summariseSpecs(specs: NonNullable<import("@/types/housing").HousingPropertyWithSpecs["specs"]>): string {
  const parts: string[] = [];
  if (specs.power?.generator_kva) parts.push(`${specs.power.generator_kva}KVA generator`);
  if (specs.power?.inverter) parts.push("inverter backup");
  if (specs.water?.source) parts.push(`${specs.water.source} water`);
  if (specs.security?.gated_estate) parts.push("gated estate");
  if (specs.internet?.fibre) parts.push("fibre internet");
  if (specs.compound?.swimming_pool) parts.push("swimming pool");
  if (specs.compound?.boys_quarter) parts.push("boys quarter");
  return parts.length ? parts.join(", ") : "Standard finishes";
}
