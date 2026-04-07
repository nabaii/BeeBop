import { verifyWebhookSignature } from "@/lib/payments/paystack";
import { confirmBooking } from "@/lib/housing/bookings";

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
    // Only confirm if this is a housing booking reference (BBH- prefix)
    if (reference.startsWith("BBH-")) {
      await confirmBooking(reference);
    }
  }

  return Response.json({ received: true });
}
