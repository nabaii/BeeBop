import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseDetail } from "@/lib/housing/verification";
import TrustBadge from "@/components/housing/TrustBadge";
import VerificationCaseActions from "./VerificationCaseActions";

export const dynamic = "force-dynamic";

const DEFAULT_CHECKS_BY_TIER: Record<
  "silver" | "gold",
  { check_type: string; label: string; required: boolean }[]
> = {
  silver: [
    { check_type: "landlord_identity", label: "Landlord identity", required: true },
    { check_type: "property_visit", label: "Physical site visit", required: true },
    { check_type: "beacon_validation", label: "BeeBop beacon at property", required: false },
    { check_type: "walkthrough_capture", label: "3D walkthrough capture", required: false },
    { check_type: "utilities_audit", label: "Utilities audit (power/water)", required: false },
    { check_type: "service_charge_audit", label: "Service charge audit", required: false },
  ],
  gold: [
    { check_type: "landlord_identity", label: "Landlord identity", required: true },
    { check_type: "property_visit", label: "Physical site visit", required: true },
    { check_type: "walkthrough_capture", label: "3D walkthrough capture", required: true },
    { check_type: "title_review", label: "Title review", required: true },
    { check_type: "agis_search", label: "AGIS title search", required: true },
    { check_type: "encumbrance_check", label: "Encumbrance / charge check", required: true },
    { check_type: "document_custody", label: "Document custody intake", required: true },
  ],
};

export default async function VerificationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getCaseDetail(id);
  if (!detail) notFound();

  const targetTier = detail.target_tier === "gold" ? "gold" : "silver";
  const playbook = DEFAULT_CHECKS_BY_TIER[targetTier];
  const checksByType = new Map(detail.checks.map((c) => [c.check_type, c]));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/housing/admin/verification"
          className="text-xs text-gray-500 hover:text-gray-700"
        >
          ← Back to queue
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-semibold text-gray-900">
              {detail.property?.title ?? "—"}
            </h1>
            <TrustBadge
              tier={detail.property?.trust_tier}
              verificationStatus={detail.property?.verification_status}
            />
            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
              target: {detail.target_tier}
            </span>
          </div>
          <p className="text-sm text-gray-500">
            {detail.property?.address} · case opened{" "}
            {new Date(detail.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Verification checks
          </h2>
          <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
            {playbook.map((p) => {
              const existing = checksByType.get(p.check_type as never);
              return (
                <VerificationCaseActions
                  key={p.check_type}
                  mode="check"
                  caseId={detail.id}
                  checkType={p.check_type}
                  label={p.label}
                  required={p.required}
                  currentStatus={existing?.status ?? "pending"}
                  currentSummary={existing?.summary ?? ""}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Resolve case
          </h2>
          <VerificationCaseActions
            mode="resolve"
            caseId={detail.id}
            targetTier={detail.target_tier}
          />

          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide pt-4">
            Trust timeline
          </h2>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            {detail.events.length === 0 ? (
              <p className="text-xs text-gray-500">No events yet.</p>
            ) : (
              <ol className="space-y-2">
                {detail.events.map((ev) => (
                  <li key={ev.id} className="text-xs">
                    <span className="text-gray-400">
                      {new Date(ev.created_at).toLocaleDateString()}
                    </span>
                    <span className="ml-2 font-medium text-gray-700">
                      {ev.event_type.replace(/_/g, " ")}
                    </span>
                    {ev.public_note && (
                      <p className="text-gray-500 pl-8 italic">{ev.public_note}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
