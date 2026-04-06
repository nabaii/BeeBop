import { verifyWebhookSignature } from "@/lib/payments/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CartItem } from "@/types";

/**
 * POST /api/payments/webhook
 *
 * Receives async Paystack webhook events (charge.success, etc.).
 * Register this URL in your Paystack dashboard → Settings → Webhooks.
 *
 * Always returns 200 immediately to acknowledge receipt — processing is async.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const rawBody = await request.text();

  // Verify the request came from Paystack
  if (!verifyWebhookSignature(rawBody, signature)) {
    return new Response("Unauthorized", { status: 401 });
  }

  let event: { event: string; data: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  // Acknowledge immediately — process async
  processWebhookEvent(event).catch((err) =>
    console.error("[webhook] processing error:", err)
  );

  return new Response("OK", { status: 200 });
}

async function processWebhookEvent(event: {
  event: string;
  data: Record<string, unknown>;
}) {
  const supabase = createAdminClient();

  if (event.event === "charge.success") {
    const reference = event.data.reference as string;
    const paidAt = event.data.paid_at as string;

    if (!reference) return;

    // Update order status to confirmed
    const { data: order } = await supabase
      .from("orders")
      .select("id, status, items, total_amount, delivery_address, customer_phone, status_history")
      .eq("payment_reference", reference)
      .single();

    if (!order || order.status === "confirmed") return;

    const historyEntry = {
      status: "confirmed",
      timestamp: new Date().toISOString(),
      updated_by: "webhook",
      notes: null,
    };

    await supabase
      .from("orders")
      .update({
        status: "confirmed",
        paid_at: paidAt,
        status_history: [...(order.status_history ?? []), historyEntry],
      })
      .eq("id", order.id);

    // Notify customer
    const { notifyOrderStatus } = await import("@/lib/notifications");
    notifyOrderStatus({
      phone: order.customer_phone,
      orderReference: reference,
      status: "confirmed",
      totalAmount: order.total_amount,
      deliveryAddress: order.delivery_address,
    }).catch(console.error);

    // Trigger sourcing split if not yet done
    const { suggestOrderSplit } = await import("@/lib/sourcing");
    suggestOrderSplit(order.id, order.items as CartItem[]).catch(console.error);

    console.log(`[webhook] Order ${reference} confirmed via webhook`);
  }
}
