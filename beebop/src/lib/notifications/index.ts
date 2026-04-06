import { sendSMS } from "./termii";
import { sendWhatsApp } from "./whatsapp";
import type { OrderStatus } from "@/types";

interface NotifyOrderParams {
  phone?: string | null;
  orderReference: string;
  status: OrderStatus;
  totalAmount?: number;
  deliveryAddress?: string;
  notes?: string | null;
}

/**
 * Send both SMS and WhatsApp for an order status event.
 * Both channels run in parallel and fail silently.
 */
export async function notifyOrderStatus(params: NotifyOrderParams): Promise<void> {
  const { phone, orderReference, status, totalAmount, deliveryAddress, notes } = params;

  if (!phone) return;

  const message = buildMessage({ orderReference, status, totalAmount, deliveryAddress, notes });
  if (!message) return;

  // Fire both channels in parallel — neither blocks the other
  await Promise.allSettled([
    sendSMS(phone, message),
    sendWhatsApp(phone, message),
  ]);
}

// ─── Message templates ────────────────────────────────────────────────────────

function buildMessage(params: {
  orderReference: string;
  status: OrderStatus;
  totalAmount?: number;
  deliveryAddress?: string;
  notes?: string | null;
}): string | null {
  const { orderReference, status, totalAmount, deliveryAddress, notes } = params;
  const amount = totalAmount
    ? `₦${totalAmount.toLocaleString("en-NG")}`
    : "";

  switch (status) {
    case "confirmed":
      return (
        `BeeBop ✅ Order ${orderReference} confirmed! ` +
        `${amount ? `Total paid: ${amount}. ` : ""}` +
        `We're now sourcing your items from our farm network. ` +
        `We'll send you a delivery window shortly.`
      );

    case "sourcing":
      return (
        `BeeBop 🌾 Great news! Order ${orderReference} is being sourced. ` +
        `Our team has assigned your items to farmers. ` +
        `${notes ? `Update: ${notes}. ` : ""}` +
        `Expect a delivery window confirmation soon.`
      );

    case "in_transit":
      return (
        `BeeBop 🚚 Your order ${orderReference} is on its way! ` +
        `${deliveryAddress ? `Delivering to: ${deliveryAddress.split(",")[0]}. ` : ""}` +
        `${notes ? `${notes}. ` : ""}` +
        `Driver will contact you on arrival.`
      );

    case "delivered":
      return (
        `BeeBop 🎉 Order ${orderReference} has been delivered! ` +
        `Thank you for ordering with BeeBop. ` +
        `Place your next order anytime at beebop.ng`
      );

    case "cancelled":
      return (
        `BeeBop ❌ Order ${orderReference} has been cancelled. ` +
        `${notes ? `Reason: ${notes}. ` : ""}` +
        `Contact us at orders@beebop.ng for assistance.`
      );

    default:
      return null;
  }
}
