import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/housing/owners";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import {
  listRoomsForProperty,
  upsertRoomsForProperty,
} from "@/lib/housing/student";
import type { StudentRoomInput } from "@/types/housing";

async function assertOwnsStudentListing(id: string, ownerId: string) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("housing_properties")
    .select("id, listing_type, owner_id")
    .eq("id", id)
    .eq("owner_id", ownerId)
    .maybeSingle();
  return data as { id: string; listing_type: string; owner_id: string } | null;
}

// GET /api/housing/owner/listings/[id]/rooms
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const listing = await assertOwnsStudentListing(id, res.owner.userId);
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (listing.listing_type !== "student") {
    return NextResponse.json(
      { error: "Rooms are only tracked for student listings" },
      { status: 400 }
    );
  }

  const rooms = await listRoomsForProperty(id);
  return NextResponse.json({ rooms });
}

// PUT /api/housing/owner/listings/[id]/rooms — bulk replace
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const listing = await assertOwnsStudentListing(id, res.owner.userId);
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (listing.listing_type !== "student") {
    return NextResponse.json(
      { error: "Rooms are only tracked for student listings" },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const rooms = (body as { rooms?: StudentRoomInput[] }).rooms;
  if (!Array.isArray(rooms)) {
    return NextResponse.json({ error: "rooms[] array is required" }, { status: 400 });
  }

  const saved = await upsertRoomsForProperty(id, rooms);
  return NextResponse.json({ rooms: saved });
}
