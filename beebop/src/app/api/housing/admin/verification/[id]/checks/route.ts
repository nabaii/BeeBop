import { NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/admin-auth";
import { getCaseDetail, upsertCheck, logTrustEvent } from "@/lib/housing/verification";
import type { VerificationCheckStatus, VerificationCheckType } from "@/types/housing";

const CHECK_TYPES: VerificationCheckType[] = [
  "landlord_identity",
  "property_visit",
  "beacon_validation",
  "walkthrough_capture",
  "utilities_audit",
  "service_charge_audit",
  "title_review",
  "agis_search",
  "encumbrance_check",
  "document_custody",
];

const CHECK_STATUSES: VerificationCheckStatus[] = [
  "pending",
  "in_progress",
  "passed",
  "failed",
  "waived",
];

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const check_type = body.check_type as VerificationCheckType;
  const status = body.status as VerificationCheckStatus;

  if (!CHECK_TYPES.includes(check_type) || !CHECK_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid check_type or status" }, { status: 400 });
  }

  const detail = await getCaseDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  const check = await upsertCheck({
    verification_case_id: id,
    property_id: detail.property_id,
    check_type,
    status,
    summary: body.summary ?? undefined,
    findings: body.findings ?? undefined,
  });

  if (!check) {
    return NextResponse.json({ error: "Failed to save check" }, { status: 500 });
  }

  // Emit an event for meaningful state transitions
  if (check_type === "property_visit" && status === "passed") {
    await logTrustEvent({
      property_id: detail.property_id,
      verification_case_id: id,
      event_type: "visit_completed",
      public_note: "BeeBop verification visit completed.",
    });
  }
  if (check_type === "walkthrough_capture" && status === "passed") {
    await logTrustEvent({
      property_id: detail.property_id,
      verification_case_id: id,
      event_type: "walkthrough_published",
      public_note: "3D walkthrough captured and published.",
    });
  }
  if (check_type === "title_review" && status === "passed") {
    await logTrustEvent({
      property_id: detail.property_id,
      verification_case_id: id,
      event_type: "title_cleared",
      public_note: "Title reviewed and cleared by BeeBop legal.",
    });
  }
  if (check_type === "encumbrance_check" && status === "failed") {
    await logTrustEvent({
      property_id: detail.property_id,
      verification_case_id: id,
      event_type: "encumbrance_flagged",
      internal_note: body.summary ?? "Encumbrance flagged.",
    });
  }

  return NextResponse.json({ check });
}
