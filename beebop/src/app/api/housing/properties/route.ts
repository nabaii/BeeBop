import { searchProperties, createProperty } from "@/lib/housing/properties";
import { upsertRoomsForProperty } from "@/lib/housing/student";
import { requireAdminApiSession } from "@/lib/admin-auth";
import type { ListingType, StudentRoomInput } from "@/types/housing";

// GET /api/housing/properties?q=&type=&area=&city=&min_price=&max_price=&bedrooms=&limit=
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const q = searchParams.get("q") ?? "";
  const type = searchParams.get("type") as ListingType | null;
  const area = searchParams.get("area") ?? undefined;
  const city = searchParams.get("city") ?? undefined;
  const min_price = searchParams.get("min_price") ? Number(searchParams.get("min_price")) : undefined;
  const max_price = searchParams.get("max_price") ? Number(searchParams.get("max_price")) : undefined;
  const bedrooms = searchParams.get("bedrooms") ? Number(searchParams.get("bedrooms")) : undefined;
  const limit = searchParams.get("limit") ? Number(searchParams.get("limit")) : 20;

  const properties = await searchProperties(q, {
    listing_type: type ?? undefined,
    area,
    city,
    min_price,
    max_price,
    bedrooms,
    maxResults: limit,
  });

  return Response.json({ properties });
}

// POST /api/housing/properties — admin only (auth checked by middleware)
export async function POST(request: Request) {
  try {
    const unauthorized = await requireAdminApiSession(request);
    if (unauthorized) return unauthorized;

    const body = await request.json();

    // Extract rooms from the body before creating the property
    const { rooms, ...propertyData } = body as {
      rooms?: StudentRoomInput[];
      [key: string]: unknown;
    };

    const property = await createProperty(propertyData as Parameters<typeof createProperty>[0]);

    if (!property) {
      return Response.json({ error: "Failed to create property" }, { status: 500 });
    }

    // If this is a student property and rooms were provided, insert them
    let savedRooms: unknown[] = [];
    if (property.listing_type === "student" && rooms && rooms.length > 0) {
      savedRooms = await upsertRoomsForProperty(property.id, rooms);
    }

    return Response.json({ property, rooms: savedRooms }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/housing/properties]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
