import { createAdminClient } from "@/lib/supabase/admin";
import type {
  HousingProperty,
  HousingPropertyDocument,
  HousingTrustEvent,
  HousingVerificationCase,
  HousingVerificationCheck,
  TrustEventType,
  TrustTier,
  VerificationCheckStatus,
  VerificationCheckType,
  VerificationStatus,
} from "@/types/housing";

export interface VerificationCaseWithContext extends HousingVerificationCase {
  property?: HousingProperty;
  checks: HousingVerificationCheck[];
  documents: HousingPropertyDocument[];
  events: HousingTrustEvent[];
}

export async function listOpenCases(): Promise<
  (HousingVerificationCase & { property_title: string; property_area: string })[]
> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("housing_verification_cases")
    .select(
      "*, housing_properties!inner(title, area, city, listing_type, trust_tier, verification_status)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("[listOpenCases]", error.message);
    return [];
  }

  return (data ?? []).map((row) => {
    const typed = row as unknown as HousingVerificationCase & {
      housing_properties?: { title?: string; area?: string; city?: string };
    };
    const prop = typed.housing_properties;
    return {
      ...typed,
      property_title: prop?.title ?? "—",
      property_area: `${prop?.area ?? "—"}, ${prop?.city ?? ""}`.trim(),
    };
  });
}

export async function getCaseDetail(
  caseId: string
): Promise<VerificationCaseWithContext | null> {
  const supabase = createAdminClient();

  const { data: row } = await supabase
    .from("housing_verification_cases")
    .select("*")
    .eq("id", caseId)
    .maybeSingle();

  if (!row) return null;
  const c = row as HousingVerificationCase;

  const [{ data: property }, { data: checks }, { data: documents }, { data: events }] =
    await Promise.all([
      supabase.from("housing_properties").select("*").eq("id", c.property_id).maybeSingle(),
      supabase
        .from("housing_verification_checks")
        .select("*")
        .eq("verification_case_id", caseId)
        .order("created_at", { ascending: true }),
      supabase
        .from("housing_property_documents")
        .select("*")
        .eq("property_id", c.property_id)
        .order("created_at", { ascending: false }),
      supabase
        .from("housing_trust_events")
        .select("*")
        .eq("property_id", c.property_id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  return {
    ...c,
    property: (property as HousingProperty) ?? undefined,
    checks: (checks as HousingVerificationCheck[]) ?? [],
    documents: (documents as HousingPropertyDocument[]) ?? [],
    events: (events as HousingTrustEvent[]) ?? [],
  };
}

export async function upsertCheck(input: {
  verification_case_id: string;
  property_id: string;
  check_type: VerificationCheckType;
  status: VerificationCheckStatus;
  summary?: string;
  performed_by?: string | null;
  findings?: Record<string, unknown>;
}): Promise<HousingVerificationCheck | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("housing_verification_checks")
    .upsert(
      {
        verification_case_id: input.verification_case_id,
        property_id: input.property_id,
        check_type: input.check_type,
        status: input.status,
        summary: input.summary ?? null,
        performed_by: input.performed_by ?? null,
        performed_at: input.status === "passed" || input.status === "failed" ? new Date().toISOString() : null,
        findings: input.findings ?? {},
      },
      { onConflict: "verification_case_id,check_type" }
    )
    .select()
    .maybeSingle();

  if (error) {
    console.error("[upsertCheck]", error.message);
    return null;
  }

  return data as HousingVerificationCheck;
}

export async function logTrustEvent(input: {
  property_id: string;
  verification_case_id?: string | null;
  event_type: TrustEventType;
  public_note?: string | null;
  internal_note?: string | null;
  actor_id?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const supabase = createAdminClient();
  await supabase.from("housing_trust_events").insert({
    property_id: input.property_id,
    verification_case_id: input.verification_case_id ?? null,
    event_type: input.event_type,
    public_note: input.public_note ?? null,
    internal_note: input.internal_note ?? null,
    actor_id: input.actor_id ?? null,
    metadata: input.metadata ?? {},
  });
}

export interface PromoteArgs {
  case_id: string;
  property_id: string;
  target_tier: TrustTier;
  summary: string;
  public_note: string;
}

/**
 * Promote a property to the target tier, close the verification case, and log events.
 * Expects all required checks to be 'passed' — caller should enforce that UI-side.
 */
export async function promoteProperty(args: PromoteArgs): Promise<boolean> {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const propertyPatch: Record<string, unknown> = {
    trust_tier: args.target_tier,
    verification_status: "verified" as VerificationStatus,
    verification_summary: args.summary,
    trust_public_note: args.public_note,
    last_verified_at: now,
    // `verified`, `verification_date`, and tier-dependent fields are set by
    // sync_housing_property_trust_fields trigger.
  };

  if (args.target_tier === "silver" || args.target_tier === "gold") {
    // make sure a silver+ listing is activatable
    propertyPatch.status = "active";
  }

  const { error: propErr } = await supabase
    .from("housing_properties")
    .update(propertyPatch)
    .eq("id", args.property_id);

  if (propErr) {
    console.error("[promoteProperty]", propErr.message);
    return false;
  }

  await supabase
    .from("housing_verification_cases")
    .update({
      status: "verified",
      completed_at: now,
      summary: args.summary,
    })
    .eq("id", args.case_id);

  await logTrustEvent({
    property_id: args.property_id,
    verification_case_id: args.case_id,
    event_type: "tier_changed",
    public_note: args.public_note,
    metadata: { target_tier: args.target_tier },
  });

  return true;
}

export async function rejectCase(input: {
  case_id: string;
  property_id: string;
  reason: string;
}): Promise<boolean> {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  await supabase
    .from("housing_verification_cases")
    .update({
      status: "rejected",
      completed_at: now,
      summary: input.reason,
    })
    .eq("id", input.case_id);

  await supabase
    .from("housing_properties")
    .update({ verification_status: "rejected" })
    .eq("id", input.property_id);

  await logTrustEvent({
    property_id: input.property_id,
    verification_case_id: input.case_id,
    event_type: "tier_changed",
    internal_note: input.reason,
    metadata: { rejected: true },
  });

  return true;
}
