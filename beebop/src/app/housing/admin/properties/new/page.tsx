"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ListingType, PricePeriod, HousingCampus } from "@/types/housing";

const DEFAULT_PERIOD: Record<ListingType, PricePeriod> = {
  shortlet: "per_night",
  rent: "per_year",
  sale: "total",
  student: "per_year",
};

const AMENITY_OPTIONS = [
  "Baths",
  "Washer",
  "Iron",
  "TV",
  "Air conditioning",
  "Wifi",
  "Kitchen",
  "Cooking basics/utensils",
  "Essentials",
  "Dedicated workspace",
  "Building staff",
  "Self check-in",
  "Exterior security cameras on property",
];

const LISTING_OPTIONS: {
  value: ListingType;
  title: string;
  blurb: string;
  icon: string;
}[] = [
  { value: "shortlet", title: "Short-let", blurb: "Nightly stays for travellers and visitors.", icon: "🏨" },
  { value: "rent", title: "For rent", blurb: "Long-term annual rentals.", icon: "🏠" },
  { value: "sale", title: "For sale", blurb: "Outright purchase listings.", icon: "🏡" },
  { value: "student", title: "Student housing", blurb: "Off-campus accommodation with room inventory.", icon: "🎓" },
];

const GENDER_OPTIONS: { value: string; label: string }[] = [
  { value: "mixed", label: "Mixed (Co-ed)" },
  { value: "male", label: "Male only" },
  { value: "female", label: "Female only" },
];

export default function NewPropertyPage() {
  const router = useRouter();
  const [listingType, setListingType] = useState<ListingType | null>(null);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Student-specific state
  const [campuses, setCampuses] = useState<HousingCampus[]>([]);
  const [selectedCampusId, setSelectedCampusId] = useState("");
  const [genderPolicy, setGenderPolicy] = useState("mixed");
  const [furnished, setFurnished] = useState(false);

  // Fetch campuses when student type is selected
  useEffect(() => {
    if (listingType === "student" && campuses.length === 0) {
      fetch("/api/housing/student/campuses")
        .then((r) => r.json())
        .then((d) => {
          if (d.campuses) setCampuses(d.campuses);
        })
        .catch(() => {});
    }
  }, [listingType, campuses.length]);

  function toggleAmenity(name: string) {
    setAmenities((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {
      listing_type: listingType,
      status: form.get("status") ?? "draft",
      title: form.get("title"),
      address: form.get("address"),
      area: form.get("area"),
      city: form.get("city") ?? "Abuja",
      price: Number(form.get("price")),
      price_period: DEFAULT_PERIOD[listingType!],
      bedrooms: Number(form.get("bedrooms")),
      bathrooms: Number(form.get("bathrooms")),
      beds: form.get("beds") ? Number(form.get("beds")) : null,
      building_size_sqm: form.get("building_size_sqm") ? Number(form.get("building_size_sqm")) : null,
      plot_size_sqm: form.get("plot_size_sqm") ? Number(form.get("plot_size_sqm")) : null,
      service_charge_amount: form.get("service_charge_amount") ? Number(form.get("service_charge_amount")) : null,
      description: form.get("description") ?? null,
      amenities: amenities.length ? amenities : null,
      photos: [],
      verified: false,
      knowledge_document: form.get("knowledge_document") ?? null,
    };

    const res = await fetch("/api/housing/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      router.push("/housing/admin");
    } else {
      const err = await res.json();
      setError(err.error ?? "Failed to create property.");
      setIsLoading(false);
    }
  }

  if (!listingType) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-semibold text-gray-900 mb-2">Add New Property</h1>
        <p className="text-sm text-gray-500 mb-6">
          What kind of listing is this? We&apos;ll tailor the form to match.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {LISTING_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setListingType(opt.value)}
              className="text-left bg-white border border-gray-200 hover:border-housing-400 hover:shadow-sm rounded-xl p-5 transition group"
            >
              <div className="text-2xl mb-2 group-hover:scale-110 transition-transform">{opt.icon}</div>
              <div className="text-sm font-semibold text-gray-900">{opt.title}</div>
              <div className="text-xs text-gray-500 mt-1">{opt.blurb}</div>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => router.push("/housing/admin")}
          className="mt-6 text-sm text-gray-600 hover:text-gray-900"
        >
          ← Cancel
        </button>
      </div>
    );
  }

  const selected = LISTING_OPTIONS.find((o) => o.value === listingType)!;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-xl font-semibold text-gray-900">
          Add New Property — {selected.title}
        </h1>
        <button
          type="button"
          onClick={() => setListingType(null)}
          className="text-sm text-housing-600 hover:text-housing-700"
        >
          Change type
        </button>
      </div>
      <p className="text-sm text-gray-500 mb-6">{selected.blurb}</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            {selected.title} Details
          </h2>

          <Field label="Status" required>
            <select name="status" className={inputCls}>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
            </select>
          </Field>

          <Field label="Property title" required>
            <input
              name="title"
              type="text"
              required
              className={inputCls}
              placeholder={titlePlaceholder(listingType)}
            />
          </Field>

          <Field label="Full address" required>
            <input
              name="address"
              type="text"
              required
              className={inputCls}
              placeholder="e.g. Plot 12, Libreville Street, Maitama, Abuja"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Area / Neighbourhood" required>
              <input name="area" type="text" required className={inputCls} placeholder="Maitama" />
            </Field>
            <Field label="City" required>
              <input
                name="city"
                type="text"
                defaultValue="Abuja"
                required
                className={inputCls}
              />
            </Field>
          </div>

          <PriceFields listingType={listingType} />

          {listingType !== "student" && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Bedrooms">
                <input name="bedrooms" type="number" min="0" defaultValue="0" className={inputCls} />
              </Field>
              <Field label="Bathrooms">
                <input name="bathrooms" type="number" min="0" defaultValue="0" className={inputCls} />
              </Field>
            </div>
          )}

          {listingType === "shortlet" && (
            <Field label="Beds (sleeping surfaces)">
              <input name="beds" type="number" min="0" className={inputCls} placeholder="e.g. 3" />
            </Field>
          )}
        </div>

        {/* Student-specific: campus, gender, furnished */}
        {listingType === "student" && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Student Housing Info
            </h2>

            <Field label="Nearest campus">
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className={inputCls}
              >
                <option value="">— Select campus —</option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.short_code}) — {c.city}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Gender policy">
                <select
                  value={genderPolicy}
                  onChange={(e) => setGenderPolicy(e.target.value)}
                  className={inputCls}
                >
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Furnished">
                <div className="flex items-center gap-3 h-[38px]">
                  <button
                    type="button"
                    onClick={() => setFurnished(!furnished)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      furnished ? "bg-housing-500" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        furnished ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                  <span className="text-sm text-gray-700">{furnished ? "Yes" : "No"}</span>
                </div>
              </Field>
            </div>
          </div>
        )}

        {listingType === "student" && (
          <div className="bg-housing-50 border border-housing-200 rounded-xl p-4 text-sm text-housing-900">
            <strong className="font-semibold">Next step:</strong> after creating this property, open it from
            the admin list to manage the room inventory before publishing.
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Description</h2>

          <Field label="Short description">
            <textarea
              name="description"
              rows={3}
              className={inputCls}
              placeholder="Brief overview of the property…"
            />
          </Field>

          <Field label="Amenities">
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((name) => {
                const active = amenities.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleAmenity(name)}
                    className={
                      active
                        ? "px-3 py-1.5 rounded-full text-xs font-medium border bg-housing-500 border-housing-500 text-white transition"
                        : "px-3 py-1.5 rounded-full text-xs font-medium border bg-white border-gray-300 text-gray-700 hover:border-housing-400 transition"
                    }
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            AI Knowledge Document
          </h2>
          <p className="text-xs text-gray-500">
            This text is injected directly into the AI context for property chats. Include full specs,
            room dimensions, infrastructure details, and neighbourhood info. Leave blank to auto-generate.
          </p>
          <textarea
            name="knowledge_document"
            rows={8}
            className={`${inputCls} font-mono text-xs`}
            placeholder={"PROPERTY: ...\nADDRESS: ...\nROOMS:\n- Master bedroom: ..."}
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-housing-500 hover:bg-housing-600 text-white font-medium py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {isLoading ? "Creating…" : "Create Property"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/housing/admin")}
            className="px-6 border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2.5 rounded-lg text-sm transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function titlePlaceholder(type: ListingType): string {
  switch (type) {
    case "shortlet":
      return "e.g. Cozy 2-Bedroom in Wuse 2";
    case "rent":
      return "e.g. 3-Bedroom Apartment, Maitama";
    case "sale":
      return "e.g. 5-Bedroom Duplex, Asokoro";
    case "student":
      return "e.g. Wracehall — Student Hostel near UniAbuja";
  }
}

function PriceFields({ listingType }: { listingType: ListingType }) {
  if (listingType === "shortlet") {
    return (
      <Field label="Price per night (₦)" required>
        <input
          name="price"
          type="number"
          min="0"
          step="1000"
          required
          className={inputCls}
          placeholder="120000"
        />
      </Field>
    );
  }
  if (listingType === "sale") {
    return (
      <Field label="Sale price (₦)" required>
        <input
          name="price"
          type="number"
          min="0"
          step="1000"
          required
          className={inputCls}
          placeholder="250000000"
        />
      </Field>
    );
  }
  if (listingType === "student") {
    return (
      <>
        {/* Hidden price input to pass form submission safely, student property prices are tracked per room */}
        <input type="hidden" name="price" value="0" />
      </>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field label="Annual rent (₦)" required>
        <input
          name="price"
          type="number"
          min="0"
          step="1000"
          required
          className={inputCls}
          placeholder="3500000"
        />
      </Field>
      <Field label="Service charge (₦/yr)">
        <input
          name="service_charge_amount"
          type="number"
          min="0"
          step="1000"
          className={inputCls}
        />
      </Field>
    </div>
  );
}

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
