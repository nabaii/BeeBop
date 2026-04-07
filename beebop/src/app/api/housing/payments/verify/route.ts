import { verifyTransaction } from "@/lib/payments/paystack";
import { confirmBooking, getBookingByReference } from "@/lib/housing/bookings";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference");

  if (!reference) {
    return Response.json({ error: "Reference is required" }, { status: 400 });
  }

  try {
    const tx = await verifyTransaction(reference);

    if (tx.status !== "success") {
      return Response.json({ verified: false, status: tx.status });
    }

    // Confirm the booking in the DB
    await confirmBooking(reference);

    const booking = await getBookingByReference(reference);

    return Response.json({
      verified: true,
      reference,
      booking,
    });
  } catch (err) {
    console.error("[/api/housing/payments/verify]", err);
    return Response.json({ error: "Verification failed" }, { status: 500 });
  }
}
