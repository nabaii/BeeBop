"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { HousingLeadStatus } from "@/types/housing";

const STATUSES: HousingLeadStatus[] = [
  "new",
  "qualifying",
  "hot",
  "booked",
  "cold",
  "closed",
];

export default function LeadActions({
  conversationId,
  status,
  notes,
}: {
  conversationId: string;
  status: HousingLeadStatus;
  notes: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [currentStatus, setCurrentStatus] = useState<HousingLeadStatus>(status);
  const [currentNotes, setCurrentNotes] = useState(notes);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setError(null);
    setSaved(false);
    const res = await fetch(`/api/housing/admin/leads/${conversationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lead_status: currentStatus,
        lead_notes: currentNotes,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed");
      return;
    }
    setSaved(true);
    startTransition(() => router.refresh());
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-3">Update lead</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <select
          value={currentStatus}
          onChange={(e) => setCurrentStatus(e.target.value as HousingLeadStatus)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <textarea
          value={currentNotes}
          onChange={(e) => setCurrentNotes(e.target.value)}
          placeholder="Internal notes"
          rows={3}
          className="md:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>
      <div className="flex items-center gap-3 mt-3">
        <button
          onClick={save}
          disabled={pending}
          className="bg-housing-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-housing-600 disabled:opacity-50"
        >
          Save
        </button>
        {saved && <span className="text-sm text-green-600">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </div>
  );
}
