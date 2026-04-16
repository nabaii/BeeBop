"use client";

import { useState } from "react";
import type { StudentUnitType, StudentRoomInput } from "@/types/housing";

const UNIT_TYPES: { value: StudentUnitType; label: string; beds: number; icon: string }[] = [
  { value: "studio",    label: "Studio / Single", beds: 1, icon: "🛏️" },
  { value: "two_man",   label: "2-Man Room",      beds: 2, icon: "🛏️🛏️" },
  { value: "three_man", label: "3-Man Room",       beds: 3, icon: "👥" },
  { value: "four_man",  label: "4-Man Room",       beds: 4, icon: "👥👥" },
  { value: "five_man",  label: "5-Man Room",       beds: 5, icon: "🏠" },
  { value: "six_man",   label: "6-Man Room",       beds: 6, icon: "🏘️" },
];

interface StudentRoomBuilderProps {
  rooms: StudentRoomInput[];
  onChange: (rooms: StudentRoomInput[]) => void;
}

export default function StudentRoomBuilder({ rooms, onChange }: StudentRoomBuilderProps) {
  const [expandedType, setExpandedType] = useState<StudentUnitType | null>(null);

  // Grouped counts
  const roomsByType = (type: StudentUnitType) => rooms.filter((r) => r.unit_type === type);

  function addRoom(type: StudentUnitType) {
    const defaultBeds = UNIT_TYPES.find((t) => t.value === type)!.beds;
    const existingCount = roomsByType(type).length;
    const newRoom: StudentRoomInput = {
      unit_type: type,
      label: `Room ${String.fromCharCode(65 + existingCount)}`,
      total_beds: defaultBeds,
      beds_available: defaultBeds,
      price_per_bed: null,
      notes: null,
    };
    onChange([...rooms, newRoom]);
    setExpandedType(type);
  }

  function updateRoom(index: number, field: keyof StudentRoomInput, value: unknown) {
    const updated = [...rooms];
    updated[index] = { ...updated[index], [field]: value };
    // Ensure beds_available doesn't exceed total_beds
    if (field === "total_beds") {
      const total = value as number;
      if (updated[index].beds_available > total) {
        updated[index].beds_available = total;
      }
    }
    onChange(updated);
  }

  function removeRoom(index: number) {
    const updated = rooms.filter((_, i) => i !== index);
    onChange(updated);
  }

  // Summary stats
  const totalRooms = rooms.length;
  const totalBeds = rooms.reduce((s, r) => s + r.total_beds, 0);
  const totalAvailable = rooms.reduce((s, r) => s + r.beds_available, 0);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Room Inventory
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Add each individual room, set its capacity, and track available beds/spaces.
          </p>
        </div>
      </div>

      {/* Unit type cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {UNIT_TYPES.map((ut) => {
          const count = roomsByType(ut.value).length;
          const isExpanded = expandedType === ut.value;
          return (
            <button
              key={ut.value}
              type="button"
              onClick={() => setExpandedType(isExpanded ? null : ut.value)}
              className={`relative text-left rounded-xl border p-4 transition-all ${
                isExpanded
                  ? "border-housing-400 bg-housing-50 shadow-sm ring-1 ring-housing-200"
                  : count > 0
                  ? "border-housing-200 bg-housing-50/40 hover:border-housing-300"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
              }`}
            >
              <div className="text-lg mb-1">{ut.icon}</div>
              <div className="text-sm font-semibold text-gray-900">{ut.label}</div>
              {count > 0 && (
                <div className="mt-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-housing-100 text-housing-700">
                    {count} room{count !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {count === 0 && (
                <div className="text-[11px] text-gray-400 mt-1">Click to add</div>
              )}
            </button>
          );
        })}
      </div>

      {/* Expanded room list for selected type */}
      {expandedType && (() => {
        const ut = UNIT_TYPES.find((t) => t.value === expandedType)!;
        const typeRooms = rooms
          .map((r, i) => ({ room: r, globalIndex: i }))
          .filter((x) => x.room.unit_type === expandedType);

        return (
          <div className="border border-housing-200 rounded-xl bg-housing-50/30 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-housing-50 border-b border-housing-200">
              <div className="flex items-center gap-2">
                <span className="text-base">{ut.icon}</span>
                <span className="text-sm font-semibold text-gray-900">{ut.label}</span>
                <span className="text-xs text-gray-500">
                  ({typeRooms.length} room{typeRooms.length !== 1 ? "s" : ""})
                </span>
              </div>
              <button
                type="button"
                onClick={() => addRoom(expandedType)}
                className="text-xs font-medium text-housing-600 hover:text-housing-700 flex items-center gap-1 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add {ut.label}
              </button>
            </div>

            {/* Room rows */}
            {typeRooms.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-gray-500 mb-3">No {ut.label.toLowerCase()}s added yet.</p>
                <button
                  type="button"
                  onClick={() => addRoom(expandedType)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-housing-600 hover:text-housing-700 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add the first {ut.label.toLowerCase()}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-housing-100">
                {typeRooms.map(({ room, globalIndex }, rowIdx) => (
                  <RoomRow
                    key={globalIndex}
                    room={room}
                    index={rowIdx}
                    maxBeds={ut.beds}
                    onUpdate={(field, value) => updateRoom(globalIndex, field, value)}
                    onRemove={() => removeRoom(globalIndex)}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Summary bar */}
      {totalRooms > 0 && (
        <div className="flex items-center gap-6 px-4 py-3 bg-gray-50 rounded-xl border border-gray-200">
          <SummaryStat label="Total rooms" value={totalRooms} />
          <SummaryStat label="Total beds" value={totalBeds} />
          <SummaryStat
            label="Available"
            value={totalAvailable}
            accent={totalAvailable > 0 ? "green" : "red"}
          />
          <SummaryStat
            label="Occupied"
            value={totalBeds - totalAvailable}
            accent="amber"
          />
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function RoomRow({
  room,
  index,
  maxBeds,
  onUpdate,
  onRemove,
}: {
  room: StudentRoomInput;
  index: number;
  maxBeds: number;
  onUpdate: (field: keyof StudentRoomInput, value: unknown) => void;
  onRemove: () => void;
}) {
  const occupiedBeds = room.total_beds - room.beds_available;
  const occupancyPct = room.total_beds > 0 ? (occupiedBeds / room.total_beds) * 100 : 0;

  return (
    <div className="px-4 py-3 hover:bg-housing-50/50 transition-colors">
      {/* Top row: label + remove */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-gray-400 w-5">#{index + 1}</span>
          <input
            type="text"
            value={room.label ?? ""}
            onChange={(e) => onUpdate("label", e.target.value)}
            placeholder={`Room ${String.fromCharCode(65 + index)}`}
            className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm w-32 focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent"
          />
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="text-gray-400 hover:text-red-500 transition-colors p-1"
          title="Remove room"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {/* Fields grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 ml-8">
        <MiniField label="Total beds">
          <input
            type="number"
            min={1}
            max={10}
            value={room.total_beds}
            onChange={(e) => onUpdate("total_beds", Math.max(1, parseInt(e.target.value) || maxBeds))}
            className={minicls}
          />
        </MiniField>
        <MiniField label="Available">
          <input
            type="number"
            min={0}
            max={room.total_beds}
            value={room.beds_available}
            onChange={(e) =>
              onUpdate("beds_available", Math.min(room.total_beds, Math.max(0, parseInt(e.target.value) || 0)))
            }
            className={minicls}
          />
        </MiniField>
        <MiniField label="Price/bed (₦)">
          <input
            type="number"
            min={0}
            step={1000}
            value={room.price_per_bed ?? ""}
            onChange={(e) => onUpdate("price_per_bed", e.target.value ? Number(e.target.value) : null)}
            placeholder="—"
            className={minicls}
          />
        </MiniField>
        <MiniField label="Notes">
          <input
            type="text"
            value={room.notes ?? ""}
            onChange={(e) => onUpdate("notes", e.target.value || null)}
            placeholder="optional"
            className={minicls}
          />
        </MiniField>
      </div>

      {/* Occupancy bar */}
      <div className="ml-8 mt-2">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                occupancyPct >= 100
                  ? "bg-red-400"
                  : occupancyPct >= 50
                  ? "bg-amber-400"
                  : "bg-emerald-400"
              }`}
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
          <span className="text-[10px] text-gray-500 whitespace-nowrap">
            {occupiedBeds}/{room.total_beds} occupied
          </span>
        </div>
      </div>
    </div>
  );
}

function MiniField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}

function SummaryStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: "green" | "red" | "amber";
}) {
  const colorCls =
    accent === "green"
      ? "text-emerald-600"
      : accent === "red"
      ? "text-red-600"
      : accent === "amber"
      ? "text-amber-600"
      : "text-gray-900";

  return (
    <div>
      <div className={`text-lg font-bold ${colorCls}`}>{value}</div>
      <div className="text-[11px] text-gray-500">{label}</div>
    </div>
  );
}

const minicls =
  "w-full border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent";
