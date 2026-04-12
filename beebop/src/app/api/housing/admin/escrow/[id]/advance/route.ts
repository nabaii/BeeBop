import { requireAdminApiSession } from "@/lib/admin-auth";
import { advanceStage } from "@/lib/housing/transactions";
import type { HousingTxStage } from "@/types/housing";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    to_stage?: HousingTxStage;
    public_note?: string;
    internal_note?: string;
    amount?: number;
  } | null;

  if (!body?.to_stage) {
    return Response.json({ error: "to_stage is required" }, { status: 400 });
  }

  const ok = await advanceStage({
    transaction_id: id,
    to_stage: body.to_stage,
    public_note: body.public_note,
    internal_note: body.internal_note,
    amount: body.amount,
  });

  if (!ok) return Response.json({ error: "Failed to advance" }, { status: 500 });
  return Response.json({ success: true });
}
