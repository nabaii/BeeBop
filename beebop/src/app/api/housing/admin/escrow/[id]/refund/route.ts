import { requireAdminApiSession } from "@/lib/admin-auth";
import { refundTransaction } from "@/lib/housing/transactions";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { reason?: string } | null;
  if (!body?.reason) {
    return Response.json({ error: "reason is required" }, { status: 400 });
  }

  const ok = await refundTransaction({ transaction_id: id, reason: body.reason });
  if (!ok) return Response.json({ error: "Failed to refund" }, { status: 500 });
  return Response.json({ success: true });
}
