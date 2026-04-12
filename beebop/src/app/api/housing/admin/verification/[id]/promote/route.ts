import { NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/admin-auth";
import { getCaseDetail, promoteProperty, rejectCase } from "@/lib/housing/verification";
import type { TrustTier } from "@/types/housing";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const action = String(body.action ?? "promote");

  const detail = await getCaseDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  if (action === "reject") {
    const reason = String(body.reason ?? "").trim();
    if (!reason) {
      return NextResponse.json({ error: "reason required" }, { status: 400 });
    }
    const ok = await rejectCase({
      case_id: id,
      property_id: detail.property_id,
      reason,
    });
    return NextResponse.json({ ok });
  }

  const target_tier = (body.target_tier as TrustTier) ?? detail.target_tier;
  if (target_tier !== "silver" && target_tier !== "gold") {
    return NextResponse.json({ error: "Invalid target_tier" }, { status: 400 });
  }

  const summary = String(body.summary ?? "").trim();
  const public_note = String(body.public_note ?? "").trim();
  if (!summary || !public_note) {
    return NextResponse.json(
      { error: "summary and public_note required" },
      { status: 400 }
    );
  }

  const ok = await promoteProperty({
    case_id: id,
    property_id: detail.property_id,
    target_tier,
    summary,
    public_note,
  });

  if (!ok) {
    return NextResponse.json({ error: "Promotion failed" }, { status: 500 });
  }

  return NextResponse.json({ ok });
}
