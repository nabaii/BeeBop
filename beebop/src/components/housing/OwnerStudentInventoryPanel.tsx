"use client";

import { useEffect, useState } from "react";
import { StudentInventoryEditor } from "./StudentInventoryEditor";
import type { StudentRoom, StudentRoomInput } from "@/types/housing";

function toInput(r: StudentRoom): StudentRoomInput {
  return {
    unit_type: r.unit_type,
    label: r.label ?? "",
    total_beds: r.total_beds,
    beds_available: r.beds_available,
    price_per_bed: r.price_per_bed ?? null,
    notes: r.notes ?? "",
  };
}

export default function OwnerStudentInventoryPanel({ listingId }: { listingId: string }) {
  const [rooms, setRooms] = useState<StudentRoomInput[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/housing/owner/listings/${listingId}/rooms`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (Array.isArray(d.rooms)) {
          setRooms((d.rooms as StudentRoom[]).map(toInput));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/housing/owner/listings/${listingId}/rooms`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rooms }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ kind: "err", text: json.error ?? "Failed to save rooms." });
      } else {
        if (Array.isArray(json.rooms)) {
          setRooms((json.rooms as StudentRoom[]).map(toInput));
        }
        setMessage({ kind: "ok", text: "Room inventory saved." });
      }
    } catch (err) {
      setMessage({
        kind: "err",
        text: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setSaving(false);
    }
  }

  const totalBeds = rooms.reduce((s, r) => s + r.total_beds, 0);
  const totalAvailable = rooms.reduce((s, r) => s + r.beds_available, 0);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Room Inventory
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Manage rooms and bed availability. Submit the listing for verification once inventory is ready.
          </p>
        </div>
        {rooms.length > 0 && (
          <div className="text-xs text-gray-600">
            {rooms.length} room{rooms.length !== 1 ? "s" : ""} · {totalAvailable}/{totalBeds} beds available
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-gray-500">Loading inventory…</p>
      ) : (
        <StudentInventoryEditor rooms={rooms} setRooms={setRooms} />
      )}

      {message && (
        <p
          className={`text-xs ${
            message.kind === "ok" ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={saving || loading}
          className="bg-housing-500 hover:bg-housing-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save inventory"}
        </button>
      </div>
    </div>
  );
}
