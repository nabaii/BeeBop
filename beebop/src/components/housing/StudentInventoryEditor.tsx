"use client";

import type { StudentRoomInput, StudentUnitType } from "@/types/housing";

export const STUDENT_UNIT_TYPES: {
  value: StudentUnitType;
  label: string;
  defaultBeds: number;
}[] = [
  { value: "studio", label: "Studio / single room", defaultBeds: 1 },
  { value: "two_man", label: "2-man room", defaultBeds: 2 },
  { value: "three_man", label: "3-man room", defaultBeds: 3 },
  { value: "four_man", label: "4-man room", defaultBeds: 4 },
  { value: "five_man", label: "5-man room", defaultBeds: 5 },
  { value: "six_man", label: "6-man room", defaultBeds: 6 },
];

export function blankStudentRoom(): StudentRoomInput {
  return {
    unit_type: "studio",
    label: "",
    total_beds: 1,
    beds_available: 1,
    price_per_bed: null,
    notes: "",
  };
}

interface Props {
  rooms: StudentRoomInput[];
  setRooms: (rooms: StudentRoomInput[]) => void;
}

export function StudentInventoryEditor({ rooms, setRooms }: Props) {
  function update(index: number, patch: Partial<StudentRoomInput>) {
    setRooms(rooms.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function remove(index: number) {
    setRooms(rooms.filter((_, i) => i !== index));
  }

  function addRoom(unitType: StudentUnitType) {
    const meta = STUDENT_UNIT_TYPES.find((u) => u.value === unitType)!;
    setRooms([
      ...rooms,
      {
        unit_type: unitType,
        label: "",
        total_beds: meta.defaultBeds,
        beds_available: meta.defaultBeds,
        price_per_bed: null,
        notes: "",
      },
    ]);
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-gray-500">
          Add each room in the property. Beds available tracks live inventory — e.g. a
          &quot;2-man room with 1 bed remaining&quot; has total_beds=2, beds_available=1.
        </p>
      </div>

      {rooms.length === 0 && (
        <div className="text-xs text-gray-400 bg-gray-50 border border-dashed border-gray-300 rounded-lg px-4 py-6 text-center">
          No rooms yet. Add one below.
        </div>
      )}

      <div className="space-y-3">
        {rooms.map((room, i) => (
          <div
            key={i}
            className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Room {i + 1}
              </span>
              <button
                type="button"
                onClick={() => remove(i)}
                className="text-xs text-red-600 hover:text-red-700"
              >
                Remove
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <LabeledField label="Unit type">
                <select
                  className={inputCls}
                  value={room.unit_type}
                  onChange={(e) => {
                    const nextType = e.target.value as StudentUnitType;
                    const meta = STUDENT_UNIT_TYPES.find((u) => u.value === nextType)!;
                    update(i, {
                      unit_type: nextType,
                      total_beds: meta.defaultBeds,
                      beds_available: Math.min(room.beds_available, meta.defaultBeds),
                    });
                  }}
                >
                  {STUDENT_UNIT_TYPES.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </LabeledField>
              <LabeledField label="Room label (optional)">
                <input
                  className={inputCls}
                  value={room.label ?? ""}
                  onChange={(e) => update(i, { label: e.target.value })}
                  placeholder="e.g. Room A12"
                />
              </LabeledField>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <LabeledField label="Total beds">
                <input
                  type="number"
                  min={1}
                  max={10}
                  className={inputCls}
                  value={room.total_beds}
                  onChange={(e) => {
                    const total = Number(e.target.value) || 1;
                    update(i, {
                      total_beds: total,
                      beds_available: Math.min(room.beds_available, total),
                    });
                  }}
                />
              </LabeledField>
              <LabeledField label="Beds available">
                <input
                  type="number"
                  min={0}
                  max={room.total_beds}
                  className={inputCls}
                  value={room.beds_available}
                  onChange={(e) =>
                    update(i, { beds_available: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </LabeledField>
              <LabeledField label="Price per bed (₦/yr)">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  className={inputCls}
                  value={room.price_per_bed ?? ""}
                  onChange={(e) =>
                    update(i, {
                      price_per_bed: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="optional"
                />
              </LabeledField>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {STUDENT_UNIT_TYPES.map((u) => (
          <button
            key={u.value}
            type="button"
            onClick={() => addRoom(u.value)}
            className="px-3 py-1.5 rounded-full text-xs font-medium border border-housing-300 bg-white text-housing-700 hover:bg-housing-50 transition"
          >
            + {u.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent";

function LabeledField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
