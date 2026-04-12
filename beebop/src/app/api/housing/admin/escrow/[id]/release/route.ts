import { requireAdminApiSession } from "@/lib/admin-auth";
import { releaseEscrow } from "@/lib/housing/transactions";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const ok = await releaseEscrow({ transaction_id: id });
  if (!ok) return Response.json({ error: "Failed to release" }, { status: 500 });
  return Response.json({ success: true });
}
