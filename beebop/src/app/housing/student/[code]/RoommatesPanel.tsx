"use client";

import { useState } from "react";
import type {
  HousingRoommateProfile,
  RoommateCleanliness,
  RoommateSleepSchedule,
} from "@/types/housing";

export default function RoommatesPanel({
  campusId,
  initial,
}: {
  campusId: string;
  initial: HousingRoommateProfile[];
}) {
  const [profiles, setProfiles] = useState<HousingRoommateProfile[]>(initial);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    display_name: "",
    gender: "" as "" | "male" | "female" | "other",
    year_of_study: "",
    course: "",
    budget_max: "",
    sleep_schedule: "" as "" | RoommateSleepSchedule,
    cleanliness: "" as "" | RoommateCleanliness,
    smoker: false,
    contact_phone: "",
    contact_email: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.display_name) {
      setError("Display name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/housing/student/roommates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campus_id: campusId,
          display_name: form.display_name,
          gender: form.gender || undefined,
          year_of_study: form.year_of_study ? Number(form.year_of_study) : undefined,
          course: form.course || undefined,
          budget_max: form.budget_max ? Number(form.budget_max) : undefined,
          sleep_schedule: form.sleep_schedule || undefined,
          cleanliness: form.cleanliness || undefined,
          smoker: form.smoker,
          contact_phone: form.contact_phone || undefined,
          contact_email: form.contact_email || undefined,
          bio: form.bio || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed");
        return;
      }
      setProfiles([data.profile, ...profiles]);
      setOpen(false);
      setForm({
        display_name: "",
        gender: "",
        year_of_study: "",
        course: "",
        budget_max: "",
        sleep_schedule: "",
        cleanliness: "",
        smoker: false,
        contact_phone: "",
        contact_email: "",
        bio: "",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Find a roommate</h2>
        <button
          onClick={() => setOpen((o) => !o)}
          className="text-sm bg-housing-500 text-white px-4 py-2 rounded-lg hover:bg-housing-600"
        >
          {open ? "Close" : "Post my profile"}
        </button>
      </div>

      {open && (
        <form
          onSubmit={submit}
          className="bg-white border border-gray-200 rounded-xl p-5 mb-6 grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          <input
            placeholder="Display name *"
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={form.gender}
            onChange={(e) =>
              setForm({ ...form, gender: e.target.value as typeof form.gender })
            }
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Gender (optional)</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
          <input
            placeholder="Year of study"
            type="number"
            value={form.year_of_study}
            onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="Course"
            value={form.course}
            onChange={(e) => setForm({ ...form, course: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="Max budget (₦ per session)"
            type="number"
            value={form.budget_max}
            onChange={(e) => setForm({ ...form, budget_max: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={form.sleep_schedule}
            onChange={(e) =>
              setForm({
                ...form,
                sleep_schedule: e.target.value as typeof form.sleep_schedule,
              })
            }
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Sleep schedule</option>
            <option value="early_bird">Early bird</option>
            <option value="night_owl">Night owl</option>
            <option value="flexible">Flexible</option>
          </select>
          <select
            value={form.cleanliness}
            onChange={(e) =>
              setForm({
                ...form,
                cleanliness: e.target.value as typeof form.cleanliness,
              })
            }
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">Cleanliness</option>
            <option value="very_tidy">Very tidy</option>
            <option value="tidy">Tidy</option>
            <option value="relaxed">Relaxed</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.smoker}
              onChange={(e) => setForm({ ...form, smoker: e.target.checked })}
            />
            Smoker
          </label>
          <input
            placeholder="Phone"
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="Email"
            value={form.contact_email}
            onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <textarea
            placeholder="A short bio (what you're looking for)"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="md:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-sm"
            rows={3}
          />
          <div className="md:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-housing-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-housing-600 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Publish profile"}
            </button>
            {error && <span className="text-sm text-red-600">{error}</span>}
          </div>
        </form>
      )}

      {profiles.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-sm text-gray-500">
          No roommate profiles yet. Post yours to start matching.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-gray-200 rounded-xl p-4"
            >
              <div className="flex items-baseline justify-between">
                <div className="font-semibold text-gray-900">{p.display_name}</div>
                <div className="text-xs text-gray-500">
                  {p.year_of_study ? `Year ${p.year_of_study}` : ""}
                </div>
              </div>
              <div className="text-xs text-gray-500 mb-2">
                {[p.gender, p.course].filter(Boolean).join(" · ")}
              </div>
              <div className="flex flex-wrap gap-1 mb-2">
                {p.sleep_schedule && (
                  <Tag>{p.sleep_schedule.replace(/_/g, " ")}</Tag>
                )}
                {p.cleanliness && <Tag>{p.cleanliness.replace(/_/g, " ")}</Tag>}
                {p.smoker ? <Tag>smoker</Tag> : <Tag>non-smoker</Tag>}
                {p.budget_max && (
                  <Tag>
                    ≤ ₦{Number(p.budget_max).toLocaleString("en-NG")}
                  </Tag>
                )}
              </div>
              {p.bio && <p className="text-sm text-gray-700 mb-2">{p.bio}</p>}
              <div className="text-xs text-gray-500">
                {[p.contact_phone, p.contact_email].filter(Boolean).join(" · ") ||
                  "Contact details hidden"}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] bg-housing-50 text-housing-700 px-2 py-0.5 rounded">
      {children}
    </span>
  );
}
