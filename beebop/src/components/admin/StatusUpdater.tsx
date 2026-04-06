"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import StatusBadge, { STATUS_CONFIG } from "./StatusBadge";
import type { OrderStatus } from "@/types";

const NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  confirmed:       ["sourcing", "cancelled"],
  sourcing:        ["in_transit", "cancelled"],
  in_transit:      ["delivered", "cancelled"],
  pending_payment: ["confirmed", "cancelled"],
};

interface StatusUpdaterProps {
  orderId: string;
  currentStatus: OrderStatus;
}

export default function StatusUpdater({ orderId, currentStatus }: StatusUpdaterProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<OrderStatus | "">("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const options = NEXT_STATUSES[currentStatus] ?? [];

  if (options.length === 0) {
    return (
      <section className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-medium text-gray-900 text-sm mb-2">Update Status</h2>
        <p className="text-xs text-gray-400">No further status transitions available.</p>
      </section>
    );
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    setError("");
    setSuccess("");

    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: selected, notes: notes || null, updated_by: "ops" }),
    });

    if (res.ok) {
      setSuccess(`Status updated to "${STATUS_CONFIG[selected]?.label}". SMS sent if phone on file.`);
      setSelected("");
      setNotes("");
      router.refresh();
    } else {
      const data = await res.json();
      setError(data.error ?? "Update failed.");
    }
    setLoading(false);
  }

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5">
      <h2 className="font-medium text-gray-900 text-sm mb-4">Update Status</h2>
      <form onSubmit={handleUpdate} className="space-y-3">
        <div className="space-y-2">
          {options.map((s) => (
            <label
              key={s}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                selected === s
                  ? "border-brand-400 bg-brand-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name="status"
                value={s}
                checked={selected === s}
                onChange={() => setSelected(s)}
                className="accent-brand-500"
              />
              <StatusBadge status={s} />
            </label>
          ))}
        </div>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional) — included in customer notification"
          rows={2}
          className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200
            focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent
            resize-none placeholder-gray-400"
        />

        {error && <p className="text-xs text-red-600">{error}</p>}
        {success && <p className="text-xs text-green-600">{success}</p>}

        <button
          type="submit"
          disabled={!selected || loading}
          className="w-full py-2 rounded-lg bg-brand-500 hover:bg-brand-600
            text-white text-sm font-medium transition-colors
            disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Updating…" : "Update & Notify Customer"}
        </button>
      </form>
    </section>
  );
}
