import { verifyTransaction } from "@/lib/payments/paystack";
import {
  confirmReservationPayment,
  getTransactionByReference,
} from "@/lib/housing/transactions";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference");

  if (!reference) {
    return Response.json({ error: "Reference is required" }, { status: 400 });
  }

  if (!reference.startsWith("BBE-")) {
    return Response.json({ error: "Not an escrow reference" }, { status: 400 });
  }

  try {
    const tx = await verifyTransaction(reference);

    if (tx.status !== "success") {
      return Response.json({ verified: false, status: tx.status });
    }

    const updated = await confirmReservationPayment(reference);
    const transaction = updated ?? (await getTransactionByReference(reference));

    return Response.json({
      verified: true,
      reference,
      transaction,
    });
  } catch (err) {
    console.error("[/api/housing/payments/escrow/verify]", err);
    return Response.json({ error: "Verification failed" }, { status: 500 });
  }
}
