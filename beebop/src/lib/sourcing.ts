import { createAdminClient } from "@/lib/supabase/admin";
import type { CartItem, SourcingSplit, SourcingAssignment } from "@/types";

interface FarmerProductRow {
  farmer_id: string;
  available_quantity: number;
  price_per_unit: number;
  lead_time_days: number;
  farmers: {
    name: string;
    phone: string;
  };
}

/**
 * Suggest a multi-farmer split for every item in the order.
 *
 * Algorithm (greedy, highest-capacity-first):
 *   For each cart item:
 *     1. Find all active farmers who supply that product, sorted by
 *        available_quantity DESC, price_per_unit ASC.
 *     2. Walk through farmers, assigning as much of each as needed
 *        until the full quantity is covered (or we run out of supply).
 *     3. Return the split plan with a `fully_covered` flag.
 *
 * The result is saved to order_sourcing for ops team approval.
 */
export async function suggestOrderSplit(
  orderId: string,
  items: CartItem[]
): Promise<SourcingSplit[]> {
  const supabase = createAdminClient();
  const splits: SourcingSplit[] = [];

  for (const item of items) {
    // Fetch farmers who can supply this product
    const { data, error } = await supabase
      .from("farmer_products")
      .select(
        `
        farmer_id,
        available_quantity,
        price_per_unit,
        lead_time_days,
        farmers ( name, phone )
      `
      )
      .eq("product_id", item.product_id)
      .eq("is_available", true)
      .gt("available_quantity", 0)
      .order("available_quantity", { ascending: false })
      .order("price_per_unit", { ascending: true });

    if (error) {
      console.error("[sourcing] farmer lookup failed:", error.message);
    }

    const rows = (data ?? []) as unknown as FarmerProductRow[];
    const assignments: SourcingAssignment[] = [];
    let remaining = item.quantity;

    for (const row of rows) {
      if (remaining <= 0) break;
      const assign = Math.min(row.available_quantity, remaining);
      assignments.push({
        farmer_id: row.farmer_id,
        farmer_name: row.farmers.name,
        farmer_phone: row.farmers.phone,
        quantity: assign,
        price_per_unit: row.price_per_unit,
        lead_time_days: row.lead_time_days,
      });
      remaining -= assign;
    }

    const totalAvailable = item.quantity - remaining;
    splits.push({
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit: item.unit,
      total_available: totalAvailable,
      fully_covered: remaining <= 0,
      assignments,
    });
  }

  // Persist the suggested split for ops approval
  await supabase.from("order_sourcing").insert({
    order_id: orderId,
    suggested_splits: splits,
    status: "pending",
  });

  return splits;
}

/**
 * Approve a sourcing split (called from admin panel in Week 4).
 */
export async function approveSourcingSplit(
  sourcingId: string,
  approvedBy: string
): Promise<void> {
  const supabase = createAdminClient();
  await supabase
    .from("order_sourcing")
    .update({ status: "approved", approved_by: approvedBy, approved_at: new Date().toISOString() })
    .eq("id", sourcingId);
}
