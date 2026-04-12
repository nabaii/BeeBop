import { verifyWebhookSignature } from "@/lib/payments/paystack";
import { confirmBooking } from "@/lib/housing/bookings";
import { confirmReservationPayment } from "@/lib/housing/transactions";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";

  if (!verifyWebhookSignature(rawBody, signature)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(rawBody) as {
    event: string;
    data: { reference: string; metadata?: Record<string, unknown> };
  };

  if (event.event === "charge.success") {
    const reference = event.data.reference;
    if (reference.startsWith("BBH-")) {
      await confirmBooking(reference);
    } else if (reference.startsWith("BBE-")) {
      await confirmReservationPayment(reference);
    }
  }

  return Response.json({ received: true });
}
