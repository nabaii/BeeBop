import { createBooking, checkAvailability } from "@/lib/housing/bookings";

// GET /api/housing/bookings/availability?property_id=&check_in=&check_out=
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const property_id = searchParams.get("property_id");
  const check_in = searchParams.get("check_in");
  const check_out = searchParams.get("check_out");

  if (!property_id || !check_in || !check_out) {
    return Response.json(
      { error: "property_id, check_in, and check_out are required" },
      { status: 400 }
    );
  }

  const result = await checkAvailability(property_id, check_in, check_out);
  return Response.json(result);
}

// POST /api/housing/bookings
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      property_id,
      guest_name,
      guest_email,
      guest_phone,
      check_in,
      check_out,
      notes,
    } = body;

    if (!property_id || !guest_name || !guest_email || !guest_phone || !check_in || !check_out) {
      return Response.json(
        { error: "Missing required booking fields" },
        { status: 400 }
      );
    }

    const result = await createBooking({
      property_id,
      guest_name,
      guest_email,
      guest_phone,
      check_in,
      check_out,
      notes,
    });

    if (!result.success) {
      return Response.json({ error: result.message }, { status: 422 });
    }

    return Response.json(result, { status: 201 });
  } catch (err) {
    console.error("[POST /api/housing/bookings]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
