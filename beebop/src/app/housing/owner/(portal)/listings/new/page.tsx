"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ListingType, PricePeriod, HousingCampus } from "@/types/housing";

interface DraftForm {
  listing_type: ListingType;
  title: string;
  address: string;
  area: string;
  city: string;
  price: string;
  price_period: PricePeriod;
  bedrooms: string;
  bathrooms: string;
  beds: string;
  building_size_sqm: string;
  description: string;
  service_charge_amount: string;
}

const DEFAULT_PERIOD: Record<ListingType, PricePeriod> = {
  shortlet: "per_night",
  rent: "per_year",
  sale: "total",
  student: "per_year",
};

function blankFor(type: ListingType): DraftForm {
  return {
    listing_type: type,
    title: "",
    address: "",
    area: "",
    city: "Abuja",
    price: "",
    price_period: DEFAULT_PERIOD[type],
    bedrooms: "0",
    bathrooms: "0",
    beds: "",
    building_size_sqm: "",
    description: "",
    service_charge_amount: "",
  };
}

const LISTING_OPTIONS: {
  value: ListingType;
  title: string;
  blurb: string;
  icon: string;
}[] = [
  {
    value: "shortlet",
    title: "Short-let",
    blurb: "Nightly stays for travellers and visitors.",
    icon: "🏨",
  },
  {
    value: "rent",
    title: "For rent",
    blurb: "Long-term annual rentals.",
    icon: "🏠",
  },
  {
    value: "sale",
    title: "For sale",
    blurb: "Outright purchase listings.",
    icon: "🏡",
  },
  {
    value: "student",
    title: "Student housing",
    blurb: "Off-campus accommodation. Add rooms later from the listing manager.",
    icon: "🎓",
  },
];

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

const GENDER_OPTIONS: { value: string; label: string }[] = [
  { value: "mixed", label: "Mixed (Co-ed)" },
  { value: "male", label: "Male only" },
  { value: "female", label: "Female only" },
];

export default function NewOwnerListingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [listingType, setListingType] = useState<ListingType | null>(null);
  const [form, setForm] = useState<DraftForm>(blankFor("shortlet"));
  const [amenities, setAmenities] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [missingFields, setMissingFields] = useState<string[]>([]);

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

  function pickType(type: ListingType) {
    setListingType(type);
    setForm(blankFor(type));
  }

  function toggleAmenity(name: string) {
    setAmenities((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  }

  async function uploadPhotos(ownerId: string): Promise<{ url: string }[]> {
    if (!files.length) return [];
    const urls: { url: string }[] = [];
    const stamp = Date.now();
    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `owners/${ownerId}/staging/${stamp}-${i}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("housing-media")
        .upload(path, f, { upsert: true, contentType: f.type || undefined });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
      const { data } = supabase.storage.from("housing-media").getPublicUrl(path);
      urls.push({ url: data.publicUrl });
    }
    return urls;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMissingFields([]);

    try {
      let ownerId: string | null = null;
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        ownerId = user?.id ?? null;
      } catch {
        ownerId = null;
      }

      if (!ownerId) {
        // Fall back to server-side owner (supports dev-skip cookie)
        try {
          const meRes = await fetch("/api/housing/owner/me");
          if (meRes.ok) {
            const me = await meRes.json();
            ownerId = me.userId ?? null;
          }
        } catch {}
      }

      if (!ownerId) {
        setError("Please sign in again.");
        setLoading(false);
        return;
      }

      let photos: { url: string }[] = [];
      try {
        photos = await uploadPhotos(ownerId);
      } catch (err) {
        console.warn("Photo upload skipped:", err);
      }

      const payload: Record<string, unknown> = {
        ...form,
        price: Number(form.price || 0),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        beds: form.beds ? Number(form.beds) : null,
        building_size_sqm: form.building_size_sqm ? Number(form.building_size_sqm) : null,
        service_charge_amount: form.service_charge_amount ? Number(form.service_charge_amount) : null,
        amenities: amenities.length ? amenities : null,
        description: form.description || null,
        photos,
        thumbnail_url: photos[0]?.url ?? null,
      };

      const res = await fetch("/api/housing/owner/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save listing.");
        if (Array.isArray(json.missing)) setMissingFields(json.missing);
        setLoading(false);
        return;
      }

      router.push(`/housing/owner/listings/${json.listing.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  if (!listingType) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-semibold text-gray-900 mb-2">Add a property</h1>
        <p className="text-sm text-gray-500 mb-6">
          What kind of listing is this? We&apos;ll tailor the form to match.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {LISTING_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => pickType(opt.value)}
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
          onClick={() => router.push("/housing/owner")}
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
        <h1 className="text-xl font-semibold text-gray-900">Add a property — {selected.title}</h1>
        <button
          type="button"
          onClick={() => setListingType(null)}
          className="text-sm text-housing-600 hover:text-housing-700"
        >
          Change type
        </button>
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Save as draft first. BeeBop verification runs once you submit the listing.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {listingType === "shortlet" && (
          <ShortletFields form={form} setForm={setForm} missing={missingFields} />
        )}
        {listingType === "rent" && <RentFields form={form} setForm={setForm} missing={missingFields} />}
        {listingType === "sale" && <SaleFields form={form} setForm={setForm} missing={missingFields} />}
        {listingType === "student" && <StudentFields form={form} setForm={setForm} missing={missingFields} />}

        {/* Student-specific: campus, gender, furnished */}
        {listingType === "student" && (
          <Panel title="Student Housing Info">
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

            <div className="flex gap-4">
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
          </Panel>
        )}

        {listingType === "student" && (
          <div className="bg-housing-50 border border-housing-200 rounded-xl p-4 text-sm text-housing-900">
            <strong className="font-semibold">Next step:</strong> after saving this draft you&apos;ll be taken
            to the listing manager, where you can add rooms/beds before submitting for verification.
          </div>
        )}

        <Panel title="Description">
          <Field label="Short description">
            <textarea
              className={inputCls}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
        </Panel>

        <Panel title="Photos">
          <p className="text-xs text-gray-500">
            Upload at least one photo. First photo becomes the thumbnail.
          </p>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            className="block w-full text-sm text-gray-700"
          />
          {files.length > 0 && (
            <p className="text-xs text-gray-500">{files.length} file(s) selected</p>
          )}
        </Panel>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-housing-500 hover:bg-housing-600 text-white font-medium py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Saving draft…" : "Save draft"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/housing/owner")}
            className="px-6 border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2.5 rounded-lg text-sm transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

interface FieldsProps {
  form: DraftForm;
  setForm: React.Dispatch<React.SetStateAction<DraftForm>>;
  missing?: string[];
}

function clsFor(base: string, missing: string[] | undefined, field: string) {
  const isMissing = missing?.includes(field);
  return isMissing
    ? `${base} border-red-500 ring-2 ring-red-200 bg-red-50`
    : base;
}

function LocationFields({ form, setForm, missing }: FieldsProps) {
  return (
    <>
      <Field label="Full address" required>
        <input
          className={clsFor(inputCls, missing, "address")}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          required
        />
      </Field>
      <Row>
        <Field label="Area" required>
          <input
            className={clsFor(inputCls, missing, "area")}
            value={form.area}
            onChange={(e) => setForm({ ...form, area: e.target.value })}
            required
          />
        </Field>
        <Field label="City" required>
          <input
            className={inputCls}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
          />
        </Field>
      </Row>
    </>
  );
}

function TitleField({ form, setForm, placeholder, missing }: FieldsProps & { placeholder: string }) {
  return (
    <Field label="Title" required>
      <input
        className={clsFor(inputCls, missing, "title")}
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        placeholder={placeholder}
        required
      />
    </Field>
  );
}

function BedsBaths({ form, setForm, showSize = true }: FieldsProps & { showSize?: boolean }) {
  return (
    <Row>
      <Field label="Bedrooms">
        <input
          type="number"
          className={inputCls}
          value={form.bedrooms}
          onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
        />
      </Field>
      <Field label="Bathrooms">
        <input
          type="number"
          className={inputCls}
          value={form.bathrooms}
          onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
        />
      </Field>
      {showSize && (
        <Field label="Building size (sqm)">
          <input
            type="number"
            className={inputCls}
            value={form.building_size_sqm}
            onChange={(e) => setForm({ ...form, building_size_sqm: e.target.value })}
          />
        </Field>
      )}
    </Row>
  );
}

function ShortletFields({ form, setForm, missing }: FieldsProps) {
  return (
    <Panel title="Short-let details">
      <TitleField form={form} setForm={setForm} missing={missing} placeholder="Cozy 2-Bed in Wuse 2" />
      <LocationFields form={form} setForm={setForm} missing={missing} />
      <Field label="Price per night (₦)" required>
        <input
          type="number"
          className={clsFor(inputCls, missing, "price")}
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          required
        />
      </Field>
      <BedsBaths form={form} setForm={setForm} />
      <Field label="Beds (sleeping surfaces)">
        <input
          type="number"
          min="0"
          className={inputCls}
          value={form.beds}
          onChange={(e) => setForm({ ...form, beds: e.target.value })}
          placeholder="e.g. 3"
        />
      </Field>
    </Panel>
  );
}

function RentFields({ form, setForm, missing }: FieldsProps) {
  return (
    <Panel title="Rental details">
      <TitleField form={form} setForm={setForm} missing={missing} placeholder="3-Bedroom Apartment, Maitama" />
      <LocationFields form={form} setForm={setForm} missing={missing} />
      <Row>
        <Field label="Annual rent (₦)" required>
          <input
            type="number"
            className={clsFor(inputCls, missing, "price")}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            required
          />
        </Field>
        <Field label="Service charge (₦/yr)">
          <input
            type="number"
            className={inputCls}
            value={form.service_charge_amount}
            onChange={(e) => setForm({ ...form, service_charge_amount: e.target.value })}
          />
        </Field>
      </Row>
      <BedsBaths form={form} setForm={setForm} />
    </Panel>
  );
}

function SaleFields({ form, setForm, missing }: FieldsProps) {
  return (
    <Panel title="Sale details">
      <TitleField form={form} setForm={setForm} missing={missing} placeholder="5-Bedroom Duplex, Asokoro" />
      <LocationFields form={form} setForm={setForm} missing={missing} />
      <Field label="Sale price (₦)" required>
        <input
          type="number"
          className={clsFor(inputCls, missing, "price")}
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          required
        />
      </Field>
      <BedsBaths form={form} setForm={setForm} />
    </Panel>
  );
}

function StudentFields({ form, setForm, missing }: FieldsProps) {
  return (
    <Panel title="Student property details">
      <TitleField form={form} setForm={setForm} missing={missing} placeholder="Wracehall — Student Hostel near UniAbuja" />
      <LocationFields form={form} setForm={setForm} missing={missing} />
    </Panel>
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
    <div className="flex-1">
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-4">{children}</div>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{title}</h2>
      {children}
    </div>
  );
}
