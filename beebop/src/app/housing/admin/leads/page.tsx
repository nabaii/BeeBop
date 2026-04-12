import Link from "next/link";
import { listLeads } from "@/lib/housing/conversations";
import type { HousingLeadStatus } from "@/types/housing";

export const dynamic = "force-dynamic";

const STATUS_FILTERS: (HousingLeadStatus | "all")[] = [
  "all",
  "new",
  "qualifying",
  "hot",
  "booked",
  "cold",
  "closed",
];

const STATUS_STYLES: Record<HousingLeadStatus, string> = {
  new: "bg-gray-100 text-gray-700",
  qualifying: "bg-amber-50 text-amber-700",
  hot: "bg-red-50 text-red-700",
  booked: "bg-green-50 text-green-700",
  cold: "bg-slate-100 text-slate-500",
  closed: "bg-gray-50 text-gray-400",
};

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status as HousingLeadStatus | undefined;
  const leads = await listLeads({ status, limit: 100 });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Leads</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        {STATUS_FILTERS.map((s) => {
          const href = s === "all" ? "/housing/admin/leads" : `/housing/admin/leads?status=${s}`;
          const active = (s === "all" && !status) || s === status;
          return (
            <Link
              key={s}
              href={href}
              className={`text-xs px-3 py-1.5 rounded-full border ${
                active
                  ? "bg-housing-500 text-white border-housing-500"
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
              }`}
            >
              {s}
            </Link>
          );
        })}
      </div>

      {leads.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          No leads yet.
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3">Messages</th>
                <th className="px-4 py-3">Last activity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">
                      {l.lead_name ?? <span className="text-gray-400">Anonymous</span>}
                    </div>
                    <div className="text-xs text-gray-500">
                      {l.lead_phone ?? l.lead_email ?? "no contact yet"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{l.mode === "search" ? "Search chat" : "Property chat"}</div>
                    <div className="text-xs text-gray-500">
                      {l.property_title ?? (l.mode === "search" ? "—" : "(deleted)")}
                    </div>
                  </td>
                  <td className="px-4 py-3">{l.message_count}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {new Date(l.last_message_at).toLocaleString("en-NG")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex text-xs font-medium px-2 py-0.5 rounded ${STATUS_STYLES[l.lead_status]}`}
                    >
                      {l.lead_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/housing/admin/leads/${l.id}`}
                      className="text-housing-600 hover:text-housing-700 text-sm"
                    >
                      Open →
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
