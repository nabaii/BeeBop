import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import TrustBadge from "@/components/housing/TrustBadge";
import { formatPrice } from "@/lib/housing/properties";
import type { HousingProperty, VerificationStatus } from "@/types/housing";

export const dynamic = "force-dynamic";

export default async function OwnerDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: listings } = await supabase
    .from("housing_properties")
    .select(
      "id, listing_type, status, title, area, city, price, price_period, bedrooms, bathrooms, " +
        "trust_tier, verification_status, verification_summary, trust_public_note, verified, created_at, updated_at"
    )
    .eq("owner_id", user?.id ?? "")
    .order("updated_at", { ascending: false });

  const rows = (listings ?? []) as unknown as HousingProperty[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Your listings</h1>
          <p className="text-sm text-gray-500 mt-1">
            Submit properties for BeeBop verification to earn Silver or Gold trust.
          </p>
        </div>
        <Link
          href="/housing/owner/listings/new"
          className="bg-housing-500 hover:bg-housing-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Add listing
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <p className="text-sm text-gray-600 mb-4">
            You haven&apos;t added any properties yet.
          </p>
          <Link
            href="/housing/owner/listings/new"
            className="inline-block bg-housing-500 hover:bg-housing-600 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            List your first property
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
          {rows.map((p) => (
            <Link
              key={p.id}
              href={`/housing/owner/listings/${p.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-gray-50 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm text-gray-900 truncate">{p.title}</p>
                  <TrustBadge tier={p.trust_tier} verificationStatus={p.verification_status} />
                </div>
                <p className="text-xs text-gray-500">
                  {p.area}, {p.city} · {p.bedrooms} bed · {formatPrice(p)} · {p.status}
                </p>
                {p.verification_summary && (
                  <p className="text-xs text-gray-400 mt-1 italic line-clamp-1">
                    {p.verification_summary}
                  </p>
                )}
              </div>
              <StatusPill status={p.verification_status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status?: VerificationStatus }) {
  const s = status ?? "unverified";
  const map: Record<VerificationStatus, { label: string; cls: string }> = {
    unverified: { label: "Draft", cls: "bg-gray-100 text-gray-700" },
    pending: { label: "Submitted", cls: "bg-blue-50 text-blue-700" },
    in_review: { label: "In review", cls: "bg-amber-50 text-amber-800" },
    verified: { label: "Verified", cls: "bg-emerald-50 text-emerald-700" },
    rejected: { label: "Rejected", cls: "bg-red-50 text-red-700" },
    expired: { label: "Expired", cls: "bg-gray-100 text-gray-600" },
  };
  const v = map[s];
  return (
    <span className={`text-[11px] font-medium px-2 py-1 rounded-full whitespace-nowrap ${v.cls}`}>
      {v.label}
    </span>
  );
}
