import { requireAdminApiSession } from "@/lib/admin-auth";
import { updateLead } from "@/lib/housing/conversations";
import type { HousingLeadStatus } from "@/types/housing";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    lead_status?: HousingLeadStatus;
    lead_notes?: string;
    lead_owner?: string | null;
  } | null;

  if (!body) return Response.json({ error: "Invalid body" }, { status: 400 });

  const ok = await updateLead({
    conversation_id: id,
    lead_status: body.lead_status,
    lead_notes: body.lead_notes,
    lead_owner: body.lead_owner,
  });

  if (!ok) return Response.json({ error: "Failed" }, { status: 500 });
  return Response.json({ success: true });
}
