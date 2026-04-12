import Link from "next/link";
import { listCampuses } from "@/lib/housing/student";

export const dynamic = "force-dynamic";

export default async function StudentHousingLanding() {
  const campuses = await listCampuses();

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <header className="mb-10">
        <div className="text-xs font-semibold text-housing-600 uppercase tracking-wider mb-2">
          BeeBop Student
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
          Verified housing for every campus
        </h1>
        <p className="text-gray-600 max-w-2xl">
          Hostels, self-contained rooms, and off-campus apartments — every listing
          vetted by BeeBop and paid into escrow per semester or session. Find a
          place, or find a roommate.
        </p>
      </header>

      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Pick your campus</h2>
        <span className="text-xs text-gray-500">{campuses.length} supported</span>
      </div>

      {campuses.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          No campuses available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {campuses.map((c) => (
            <Link
              key={c.id}
              href={`/housing/student/${c.short_code}`}
              className="bg-white border border-gray-200 rounded-xl p-5 hover:border-housing-300 hover:shadow-sm transition"
            >
              <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">
                {c.short_code}
              </div>
              <div className="font-semibold text-gray-900">{c.name}</div>
              <div className="text-sm text-gray-500 mt-1">
                {c.city}, {c.state}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
