import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import StatusBadge from "@/components/admin/StatusBadge";
import type { OrderStatus, CartItem } from "@/types";

interface Order {
  id: string;
  payment_reference: string | null;
  items: CartItem[];
  total_amount: number;
  status: OrderStatus;
  delivery_address: string;
  customer_phone: string | null;
  customer_email: string | null;
  created_at: string;
  paid_at: string | null;
}

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "",                label: "All" },
  { value: "pending_payment", label: "Unpaid" },
  { value: "confirmed",       label: "Confirmed" },
  { value: "sourcing",        label: "Sourcing" },
  { value: "in_transit",      label: "In Transit" },
  { value: "delivered",       label: "Delivered" },
  { value: "cancelled",       label: "Cancelled" },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const supabase = createAdminClient();

  let query = supabase
    .from("orders")
    .select("id, payment_reference, items, total_amount, status, delivery_address, customer_phone, customer_email, created_at, paid_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (status) query = query.eq("status", status);

  const { data: orders, error } = await query;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Orders</h1>
        <span className="text-sm text-gray-500">
          {orders?.length ?? 0} order{orders?.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-6 flex-wrap">
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value ? `/admin?status=${tab.value}` : "/admin"}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              (status ?? "") === tab.value
                ? "bg-brand-500 text-white font-medium"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-600 mb-4">Error loading orders: {error.message}</p>
      )}

      {!orders?.length ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm text-gray-400 mb-2">—</p>
          <p className="text-sm">No orders yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Reference</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Items</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Delivery</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(orders as Order[]).map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">
                    {order.payment_reference ?? order.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                    <span className="block text-xs text-gray-400 truncate max-w-[140px]">
                      {order.items.map((i) => i.product_name).join(", ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-900 font-medium">
                    ₦{order.total_amount.toLocaleString("en-NG")}
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[160px]">
                    <span className="truncate block">{order.delivery_address.split(",")[0]}</span>
                    {order.customer_phone && (
                      <span className="text-xs text-gray-400">{order.customer_phone}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(order.created_at).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="text-brand-600 hover:text-brand-700 text-xs font-medium"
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
