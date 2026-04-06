import type { CartItem } from "@/types";

export interface ReceiptData {
  order_reference: string;
  order_id: string;
  items: CartItem[];
  total_amount: number;
  delivery_address: string;
  delivery_date?: string | null;
  notes?: string | null;
  paid_at?: string;
}

/**
 * Generate a plain-text order receipt suitable for display in chat,
 * SMS, and WhatsApp (Week 4).
 */
export function generateReceiptText(r: ReceiptData): string {
  const date = r.paid_at
    ? new Date(r.paid_at).toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Lagos",
      })
    : new Date().toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Lagos",
      });

  const lines: string[] = [
    "─────────────────────────",
    "       BEEBOP RECEIPT     ",
    "─────────────────────────",
    `Ref:  ${r.order_reference}`,
    `Date: ${date}`,
    "",
    "ITEMS",
    ...r.items.map(
      (i) =>
        `• ${i.product_name}\n  ${i.quantity} ${i.unit} × ₦${i.price_per_unit.toLocaleString("en-NG")} = ₦${i.subtotal.toLocaleString("en-NG")}`
    ),
    "",
    `TOTAL: ₦${r.total_amount.toLocaleString("en-NG")}`,
    "",
    "DELIVERY",
    r.delivery_address,
    r.delivery_date ? `Requested by: ${r.delivery_date}` : "",
    r.notes ? `Notes: ${r.notes}` : "",
    "",
    "What happens next:",
    "1. BeeBop team confirms sourcing",
    "2. You receive delivery window via WhatsApp",
    "3. Driver contacts you on arrival",
    "─────────────────────────",
    "Thank you for ordering with BeeBop!",
  ].filter((line) => line !== null);

  return lines.join("\n").trim();
}

/**
 * Generate a compact one-liner summary (for chat bubble / notification).
 */
export function generateReceiptSummary(r: ReceiptData): string {
  return (
    `Order ${r.order_reference} confirmed — ` +
    `${r.items.length} item${r.items.length !== 1 ? "s" : ""}, ` +
    `₦${r.total_amount.toLocaleString("en-NG")} paid. ` +
    `Delivery to: ${r.delivery_address.split(",")[0]}.`
  );
}
