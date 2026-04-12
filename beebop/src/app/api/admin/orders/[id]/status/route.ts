import { createAdminClient } from "@/lib/supabase/admin";
import { notifyOrderStatus } from "@/lib/notifications";
import { requireAdminApiSession } from "@/lib/admin-auth";
import type { OrderStatus } from "@/types";

const VALID_STATUSES: OrderStatus[] = [
  "confirmed",
  "sourcing",
  "in_transit",
  "delivered",
  "cancelled",
];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const { status, notes, updated_by } = await request.json();

  if (!VALID_STATUSES.includes(status)) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  const supabase = createAdminClient();

  // Fetch current order for notification data
  const { data: order, error: fetchError } = await supabase
    .from("orders")
    .select("id, payment_reference, status, total_amount, delivery_address, customer_phone, status_history")
    .eq("id", id)
    .single();

  if (fetchError || !order) {
    return Response.json({ error: "Order not found" }, { status: 404 });
  }

  // Append to status_history
  const historyEntry = {
    status,
    timestamp: new Date().toISOString(),
    updated_by: updated_by ?? "admin",
    notes: notes ?? null,
  };

  const updatedHistory = [...(order.status_history ?? []), historyEntry];

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      status,
      status_history: updatedHistory,
      ...(status === "delivered" ? { receipt_sent: true } : {}),
    })
    .eq("id", id);

  if (updateError) {
    return Response.json({ error: updateError.message }, { status: 500 });
  }

  // Fire notification async (non-blocking)
  notifyOrderStatus({
    phone: order.customer_phone,
    orderReference: order.payment_reference ?? id.slice(0, 8).toUpperCase(),
    status,
    totalAmount: order.total_amount,
    deliveryAddress: order.delivery_address,
    notes,
  }).catch(console.error);

  return Response.json({ ok: true, status, order_id: id });
}
