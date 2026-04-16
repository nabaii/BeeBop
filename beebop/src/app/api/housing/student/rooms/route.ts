import { listRoomsForProperty, upsertRoomsForProperty } from "@/lib/housing/student";
import { requireAdminApiSession } from "@/lib/admin-auth";
import type { StudentRoomInput } from "@/types/housing";

// GET /api/housing/student/rooms?property_id=...
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const propertyId = searchParams.get("property_id");

  if (!propertyId) {
    return Response.json(
      { error: "property_id is required" },
      { status: 400 }
    );
  }

  const rooms = await listRoomsForProperty(propertyId);
  return Response.json({ rooms });
}

// PUT /api/housing/student/rooms — bulk upsert rooms for a property
export async function PUT(request: Request) {
  try {
    const unauthorized = await requireAdminApiSession(request);
    if (unauthorized) return unauthorized;

    const body = await request.json();
    const { property_id, rooms } = body as {
      property_id?: string;
      rooms?: StudentRoomInput[];
    };

    if (!property_id) {
      return Response.json(
        { error: "property_id is required" },
        { status: 400 }
      );
    }
    if (!rooms || !Array.isArray(rooms)) {
      return Response.json(
        { error: "rooms[] array is required" },
        { status: 400 }
      );
    }

    const saved = await upsertRoomsForProperty(property_id, rooms);
    return Response.json({ rooms: saved });
  } catch (err) {
    console.error("[PUT /api/housing/student/rooms]", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
