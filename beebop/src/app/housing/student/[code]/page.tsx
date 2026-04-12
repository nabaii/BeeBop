import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getCampusByCode,
  listStudentListings,
  listRoommateProfiles,
} from "@/lib/housing/student";
import PropertyCard from "@/components/housing/PropertyCard";
import RoommatesPanel from "./RoommatesPanel";

export const dynamic = "force-dynamic";

export default async function CampusStudentPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const campus = await getCampusByCode(code.toUpperCase());
  if (!campus) return notFound();

  const [listings, roommates] = await Promise.all([
    listStudentListings({ campus_id: campus.id, limit: 24 }),
    listRoommateProfiles({ campus_id: campus.id }),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <Link
        href="/housing/student"
        className="text-sm text-housing-600 hover:text-housing-700"
      >
        ← All campuses
      </Link>
      <header className="mt-3 mb-8">
        <div className="text-xs font-semibold text-housing-600 uppercase tracking-wider mb-1">
          {campus.short_code}
        </div>
        <h1 className="text-3xl font-bold text-gray-900">{campus.name}</h1>
        <p className="text-gray-500 mt-1">
          {campus.city}, {campus.state}
          {campus.address ? ` · ${campus.address}` : ""}
        </p>
      </header>

      <section className="mb-12">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Verified student housing
        </h2>
        {listings.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
            No listings near {campus.short_code} yet — check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.map((l) => (
              <div key={l.id} className="space-y-2">
                <PropertyCard property={l} />
                {l.unit && (
                  <div className="text-xs text-gray-500 px-1">
                    {l.unit.room_type.replace(/_/g, " ")} ·{" "}
                    {l.unit.lease_term.replace(/_/g, " ")}
                    {l.unit.distance_to_gate_m
                      ? ` · ${l.unit.distance_to_gate_m}m to gate`
                      : ""}
                    {l.unit.furnished ? " · furnished" : ""}
                    {l.unit.meals_included ? " · meals included" : ""}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <RoommatesPanel campusId={campus.id} initial={roommates} />
      </section>
    </div>
  );
}
