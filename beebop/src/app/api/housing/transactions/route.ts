import { createTransactionAndInitiateReservation } from "@/lib/housing/transactions";
import type { HousingTxType } from "@/types/housing";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | {
        property_id?: string;
        tx_type?: HousingTxType;
        buyer_name?: string;
        buyer_email?: string;
        buyer_phone?: string;
        buyer_id?: string | null;
        notes?: string;
        reservation_amount?: number;
      }
    | null;

  if (
    !body?.property_id ||
    !body.tx_type ||
    !body.buyer_name ||
    !body.buyer_email ||
    !body.buyer_phone
  ) {
    return Response.json(
      { error: "property_id, tx_type, buyer_name, buyer_email, buyer_phone are required" },
      { status: 400 }
    );
  }

  if (body.tx_type !== "sale_purchase" && body.tx_type !== "rent_lease") {
    return Response.json({ error: "Invalid tx_type" }, { status: 400 });
  }

  const result = await createTransactionAndInitiateReservation({
    property_id: body.property_id,
    tx_type: body.tx_type,
    buyer_name: body.buyer_name,
    buyer_email: body.buyer_email,
    buyer_phone: body.buyer_phone,
    buyer_id: body.buyer_id ?? null,
    notes: body.notes,
    reservation_amount: body.reservation_amount,
  });

  if (!result.success) {
    return Response.json({ error: result.message ?? "Failed" }, { status: 400 });
  }

  return Response.json({
    transaction: result.transaction,
    payment_url: result.payment_url,
  });
}
