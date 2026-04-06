import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import StatusBadge from "@/components/admin/StatusBadge";
import StatusUpdater from "@/components/admin/StatusUpdater";
import type { CartItem, OrderStatus, SourcingSplit } from "@/types";

interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  updated_by: string;
  notes: string | null;
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();

  const [{ data: order }, { data: sourcing }] = await Promise.all([
    supabase.from("orders").select("*").eq("id", id).single(),
    supabase
      .from("order_sourcing")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!order) notFound();

  const items = order.items as CartItem[];
  const history = (order.status_history ?? []) as StatusHistoryEntry[];
  const splits = sourcing?.suggested_splits as SourcingSplit[] | null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin" className="text-sm text-gray-500 hover:text-gray-700">
          ← Orders
        </Link>
        <h1 className="text-lg font-semibold text-gray-900">
          {order.payment_reference ?? id.slice(0, 8).toUpperCase()}
        </h1>
        <StatusBadge status={order.status as OrderStatus} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left — order details */}
        <div className="lg:col-span-2 space-y-6">

          {/* Items */}
          <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-medium text-gray-900 text-sm">Order Items</h2>
              <span className="text-sm font-semibold text-gray-900">
                ₦{order.total_amount.toLocaleString("en-NG")}
              </span>
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.product_id}>
                    <td className="px-5 py-3 text-gray-800">{item.product_name}</td>
                    <td className="px-5 py-3 text-gray-500 text-right">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-right">
                      ₦{item.price_per_unit.toLocaleString("en-NG")}/{item.unit}
                    </td>
                    <td className="px-5 py-3 text-gray-900 font-medium text-right">
                      ₦{item.subtotal.toLocaleString("en-NG")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Sourcing split */}
          {splits && splits.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-medium text-gray-900 text-sm">Sourcing Split</h2>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    sourcing?.status === "approved"
                      ? "bg-green-100 text-green-700"
                      : sourcing?.status === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {sourcing?.status ?? "pending"}
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {splits.map((split) => (
                  <div key={split.product_id} className="px-5 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-gray-800">
                        {split.product_name}
                      </p>
                      <span className="text-xs text-gray-500">
                        {split.quantity} {split.unit} needed
                        {!split.fully_covered && (
                          <span className="ml-1 text-red-500 font-medium">⚠ Partial</span>
                        )}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {split.assignments.map((a) => (
                        <div
                          key={a.farmer_id}
                          className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 rounded px-3 py-1.5"
                        >
                          <span className="font-medium">{a.farmer_name}</span>
                          <span>{a.quantity} {split.unit}</span>
                          <span className="text-gray-400">{a.farmer_phone}</span>
                          <span>{a.lead_time_days}d lead</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Status history */}
          {history.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100">
                <h2 className="font-medium text-gray-900 text-sm">Status History</h2>
              </div>
              <div className="px-5 py-3 space-y-3">
                {[...history].reverse().map((entry, i) => (
                  <div key={i} className="flex gap-3 text-sm">
                    <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-brand-400 mt-1.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={entry.status} />
                        <span className="text-xs text-gray-400">
                          {new Date(entry.timestamp).toLocaleString("en-NG", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                        <span className="text-xs text-gray-400">by {entry.updated_by}</span>
                      </div>
                      {entry.notes && (
                        <p className="text-xs text-gray-500 mt-0.5">{entry.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right — actions & info */}
        <div className="space-y-4">

          {/* Customer info */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3 text-sm">
            <h2 className="font-medium text-gray-900">Customer</h2>
            {order.customer_phone && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Phone</p>
                <p className="text-gray-700">{order.customer_phone}</p>
              </div>
            )}
            {order.customer_email && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Email</p>
                <p className="text-gray-700">{order.customer_email}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Delivery address</p>
              <p className="text-gray-700">{order.delivery_address}</p>
            </div>
            {order.delivery_date && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Requested by</p>
                <p className="text-gray-700">{order.delivery_date}</p>
              </div>
            )}
            {order.notes && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Notes</p>
                <p className="text-gray-600 italic">{order.notes}</p>
              </div>
            )}
          </section>

          {/* Payment info */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3 text-sm">
            <h2 className="font-medium text-gray-900">Payment</h2>
            <div className="flex justify-between">
              <span className="text-gray-500">Total</span>
              <span className="font-semibold text-gray-900">
                ₦{order.total_amount.toLocaleString("en-NG")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Reference</span>
              <span className="font-mono text-xs text-gray-700">
                {order.payment_reference ?? "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Paid at</span>
              <span className="text-gray-700 text-xs">
                {order.paid_at
                  ? new Date(order.paid_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })
                  : "—"}
              </span>
            </div>
          </section>

          {/* Status updater */}
          <StatusUpdater orderId={order.id} currentStatus={order.status as OrderStatus} />
        </div>
      </div>
    </div>
  );
}
