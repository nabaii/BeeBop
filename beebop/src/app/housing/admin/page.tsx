import Link from "next/link";
import { listPropertiesAdmin } from "@/lib/housing/properties";
import { formatPrice } from "@/lib/housing/properties";
import type { HousingProperty } from "@/types/housing";

const STATUS_COLORS: Record<string, string> = {
  draft:       "bg-gray-100 text-gray-600",
  active:      "bg-emerald-100 text-emerald-700",
  under_offer: "bg-amber-100 text-amber-700",
  sold:        "bg-blue-100 text-blue-700",
  delisted:    "bg-red-100 text-red-600",
};

const TYPE_LABELS: Record<string, string> = {
  shortlet: "Short-let",
  sale:     "For Sale",
  rent:     "For Rent",
};

export default async function HousingAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const properties = await listPropertiesAdmin(status);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Properties</h1>
        <Link
          href="/housing/admin/properties/new"
          className="flex items-center gap-2 bg-housing-500 hover:bg-housing-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Add Property
        </Link>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-6 flex-wrap">
        {[
          { value: "",           label: "All" },
          { value: "draft",      label: "Draft" },
          { value: "active",     label: "Active" },
          { value: "under_offer",label: "Under Offer" },
          { value: "sold",       label: "Sold" },
          { value: "delisted",   label: "Delisted" },
        ].map((tab) => (
          <Link
            key={tab.value}
            href={tab.value ? `/housing/admin?status=${tab.value}` : "/housing/admin"}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              (status ?? "") === tab.value
                ? "bg-housing-500 text-white font-medium"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {!properties.length ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm text-gray-400 mb-2">—</p>
          <p className="text-sm">No properties found.</p>
          <Link href="/housing/admin/properties/new" className="text-sm text-housing-600 hover:text-housing-700 mt-2 inline-block">
            Add the first one →
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Property</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Price</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Beds</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Added</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(properties as HousingProperty[]).map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 truncate max-w-[200px]">{p.title}</p>
                    <p className="text-xs text-gray-400">{p.area}, {p.city}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{TYPE_LABELS[p.listing_type]}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{formatPrice(p)}</td>
                  <td className="px-4 py-3 text-gray-600">{p.bedrooms > 0 ? p.bedrooms : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[p.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(p.created_at).toLocaleDateString("en-NG", {
                      day: "numeric", month: "short",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/housing/property/${p.id}`}
                      className="text-housing-600 hover:text-housing-700 text-xs font-medium"
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
