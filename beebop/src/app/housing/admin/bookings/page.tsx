import { createAdminClient } from "@/lib/supabase/admin";

interface Booking {
  id: string;
  property_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  nights: number;
  total_amount: number;
  service_fee: number;
  status: string;
  payment_reference: string | null;
  created_at: string;
  housing_properties?: { title: string; area: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending_payment: "bg-gray-100 text-gray-600",
  confirmed:       "bg-emerald-100 text-emerald-700",
  checked_in:      "bg-blue-100 text-blue-700",
  completed:       "bg-housing-100 text-housing-700",
  cancelled:       "bg-red-100 text-red-600",
};

export default async function HousingAdminBookingsPage() {
  const supabase = createAdminClient();

  const { data: bookings } = await supabase
    .from("housing_bookings")
    .select("*, housing_properties(title, area)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Bookings</h1>
        <span className="text-sm text-gray-500">
          {bookings?.length ?? 0} booking{bookings?.length !== 1 ? "s" : ""}
        </span>
      </div>

      {!bookings?.length ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-3xl mb-2">📅</p>
          <p className="text-sm">No bookings yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Reference</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Property</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Guest</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Dates</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Booked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(bookings as Booking[]).map((b) => (
                <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">
                    {b.payment_reference ?? b.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 truncate max-w-[140px]">
                      {b.housing_properties?.title ?? "—"}
                    </p>
                    <p className="text-xs text-gray-400">{b.housing_properties?.area}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-900">{b.guest_name}</p>
                    <p className="text-xs text-gray-400">{b.guest_phone}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    <p>{formatDate(b.check_in)} →</p>
                    <p>{formatDate(b.check_out)}</p>
                    <p className="text-xs text-gray-400">{b.nights} night{b.nights !== 1 ? "s" : ""}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    ₦{b.total_amount.toLocaleString("en-NG")}
                    <p className="text-xs text-gray-400 font-normal">fee: ₦{b.service_fee.toLocaleString("en-NG")}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[b.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {b.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(b.created_at).toLocaleDateString("en-NG", {
                      day: "numeric", month: "short",
                    })}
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

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}
