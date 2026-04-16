import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TrustBadge from "@/components/housing/TrustBadge";
import OwnerStudentInventoryPanel from "@/components/housing/OwnerStudentInventoryPanel";
import { formatPrice } from "@/lib/housing/properties";
import SubmitForVerificationButton from "./SubmitForVerificationButton";
import type { HousingProperty, HousingTrustEvent } from "@/types/housing";

export const dynamic = "force-dynamic";

export default async function OwnerListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: listing } = await supabase
    .from("housing_properties")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user?.id ?? "")
    .maybeSingle();

  if (!listing) notFound();
  const l = listing as HousingProperty;

  const { data: events } = await supabase
    .from("housing_trust_events")
    .select("*")
    .eq("property_id", id)
    .order("created_at", { ascending: false })
    .limit(20);

  const feed = (events ?? []) as HousingTrustEvent[];

  const canSubmit =
    l.verification_status === "unverified" ||
    l.verification_status === "rejected" ||
    l.verification_status === "expired";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/housing/owner"
          className="text-xs text-gray-500 hover:text-gray-700"
        >
          ← Back to listings
        </Link>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-semibold text-gray-900">{l.title}</h1>
            <TrustBadge tier={l.trust_tier} verificationStatus={l.verification_status} size="md" />
          </div>
          <p className="text-sm text-gray-500">
            {l.area}, {l.city} · {formatPrice(l)} · {l.listing_type} · status {l.status}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SubmitForVerificationButton
            listingId={l.id}
            listingType={l.listing_type}
            disabled={!canSubmit}
            currentStatus={l.verification_status ?? "unverified"}
          />
        </div>
      </div>

      {l.verification_summary && (
        <div className="bg-housing-50 border border-housing-200 rounded-xl p-4 text-sm text-housing-900">
          <strong className="font-semibold">BeeBop trust note:</strong>{" "}
          {l.verification_summary}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Panel title="Listing details">
          <dl className="text-sm space-y-2">
            <Row label="Address" value={l.address} />
            <Row label="Bedrooms / Bathrooms" value={`${l.bedrooms} / ${l.bathrooms}`} />
            {l.building_size_sqm && (
              <Row label="Building size" value={`${l.building_size_sqm} sqm`} />
            )}
            {l.service_charge_amount != null && (
              <Row
                label="Service charge"
                value={`₦${Number(l.service_charge_amount).toLocaleString("en-NG")}`}
              />
            )}
            <Row label="Listing source" value={l.listing_source ?? "owner_self_serve"} />
            <Row label="Title status" value={l.title_status ?? "unknown"} />
            <Row label="Encumbrance" value={l.encumbrance_status ?? "unknown"} />
            <Row label="Document custody" value={l.document_custody_status ?? "n/a"} />
            <Row label="Escrow enabled" value={l.escrow_enabled ? "Yes" : "No"} />
          </dl>
        </Panel>

        <Panel title="Photos">
          {l.photos?.length ? (
            <div className="grid grid-cols-3 gap-2">
              {l.photos.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={p.url}
                  alt={p.caption ?? "Listing photo"}
                  className="w-full h-20 object-cover rounded-md border border-gray-200"
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500">No photos uploaded yet.</p>
          )}
        </Panel>
      </div>

      {l.listing_type === "student" && (
        <OwnerStudentInventoryPanel listingId={l.id} />
      )}

      <Panel title="Trust timeline">
        {feed.length === 0 ? (
          <p className="text-xs text-gray-500">No trust events yet.</p>
        ) : (
          <ol className="space-y-3">
            {feed.map((ev) => (
              <li key={ev.id} className="flex gap-3 text-sm">
                <span className="text-xs text-gray-400 whitespace-nowrap w-28 pt-0.5">
                  {new Date(ev.created_at).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <div>
                  <p className="font-medium text-gray-800">
                    {ev.event_type.replace(/_/g, " ")}
                  </p>
                  {ev.public_note && (
                    <p className="text-xs text-gray-500">{ev.public_note}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{title}</h2>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-gray-900 text-right">{value}</dd>
    </div>
  );
}
