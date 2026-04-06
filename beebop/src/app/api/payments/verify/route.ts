import { verifyTransaction } from "@/lib/payments/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { suggestOrderSplit } from "@/lib/sourcing";
import { generateReceiptText } from "@/lib/receipts";
import { notifyOrderStatus } from "@/lib/notifications";
import type { CartItem } from "@/types";

/**
 * GET /api/payments/verify?reference=BBP-XXXX
 *
 * Called by the /payments/verify page after Paystack redirects the buyer back.
 * Verifies payment with Paystack, updates order status, and returns receipt data.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference");

  if (!reference) {
    return Response.json({ error: "Missing reference" }, { status: 400 });
  }

  try {
    // 1. Verify with Paystack
    const tx = await verifyTransaction(reference);

    if (tx.status !== "success") {
      return Response.json(
        { error: "Payment not successful", status: tx.status },
        { status: 402 }
      );
    }

    const supabase = createAdminClient();

    // 2. Fetch the order
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .eq("payment_reference", reference)
      .single();

    if (fetchError || !order) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }

    // 3. Update order to confirmed + append status history entry
    const historyEntry = {
      status: "confirmed",
      timestamp: new Date().toISOString(),
      updated_by: "payment",
      notes: null,
    };
    await supabase
      .from("orders")
      .update({
        status: "confirmed",
        paid_at: tx.paid_at,
        status_history: [...(order.status_history ?? []), historyEntry],
      })
      .eq("id", order.id);

    // 3a. Send order confirmed notification
    notifyOrderStatus({
      phone: order.customer_phone,
      orderReference: reference,
      status: "confirmed",
      totalAmount: order.total_amount,
      deliveryAddress: order.delivery_address,
    }).catch(console.error);

    // 4. Trigger sourcing split if not already done
    const { count } = await supabase
      .from("order_sourcing")
      .select("id", { count: "exact", head: true })
      .eq("order_id", order.id);

    if (!count || count === 0) {
      suggestOrderSplit(order.id, order.items as CartItem[]).catch(console.error);
    }

    // 5. Generate receipt text
    const receipt = generateReceiptText({
      order_reference: reference,
      order_id: order.id,
      items: order.items as CartItem[],
      total_amount: order.total_amount,
      delivery_address: order.delivery_address,
      delivery_date: order.delivery_date,
      notes: order.notes,
      paid_at: tx.paid_at,
    });

    return Response.json({
      success: true,
      order_reference: reference,
      order_id: order.id,
      total_amount: order.total_amount,
      delivery_address: order.delivery_address,
      receipt_text: receipt,
    });
  } catch (err) {
    console.error("[/api/payments/verify]", err);
    return Response.json({ error: "Verification failed" }, { status: 500 });
  }
}
