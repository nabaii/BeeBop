"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ListingType, PricePeriod } from "@/types/housing";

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
  building_size_sqm: string;
  description: string;
  amenities: string;
  service_charge_amount: string;
}

const BLANK: DraftForm = {
  listing_type: "shortlet",
  title: "",
  address: "",
  area: "",
  city: "Abuja",
  price: "",
  price_period: "per_night",
  bedrooms: "0",
  bathrooms: "0",
  building_size_sqm: "",
  description: "",
  amenities: "",
  service_charge_amount: "",
};

export default function NewOwnerListingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [form, setForm] = useState<DraftForm>(BLANK);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Please sign in again.");
        setLoading(false);
        return;
      }

      const photos = await uploadPhotos(user.id);

      const payload = {
        ...form,
        price: Number(form.price),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        building_size_sqm: form.building_size_sqm ? Number(form.building_size_sqm) : null,
        service_charge_amount: form.service_charge_amount ? Number(form.service_charge_amount) : null,
        amenities: form.amenities
          ? form.amenities.split(",").map((s) => s.trim()).filter(Boolean)
          : null,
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

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-gray-900 mb-2">Add a property</h1>
      <p className="text-sm text-gray-500 mb-6">
        Save as draft first. BeeBop verification runs once you submit the listing.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Panel title="Core details">
          <Row>
            <Field label="Listing type" required>
              <select
                className={inputCls}
                value={form.listing_type}
                onChange={(e) => setForm({ ...form, listing_type: e.target.value as ListingType })}
              >
                <option value="shortlet">Short-let</option>
                <option value="sale">For sale</option>
                <option value="rent">For rent</option>
              </select>
            </Field>
            <Field label="Price period" required>
              <select
                className={inputCls}
                value={form.price_period}
                onChange={(e) =>
                  setForm({ ...form, price_period: e.target.value as PricePeriod })
                }
              >
                <option value="per_night">Per night</option>
                <option value="per_year">Per year</option>
                <option value="total">Total (sale)</option>
              </select>
            </Field>
          </Row>
          <Field label="Title" required>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Luxury 3-Bedroom Apartment, Maitama"
              required
            />
          </Field>
          <Field label="Full address" required>
            <input
              className={inputCls}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              required
            />
          </Field>
          <Row>
            <Field label="Area" required>
              <input
                className={inputCls}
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
          <Row>
            <Field label="Price (₦)" required>
              <input
                type="number"
                className={inputCls}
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
            <Field label="Building size (sqm)">
              <input
                type="number"
                className={inputCls}
                value={form.building_size_sqm}
                onChange={(e) => setForm({ ...form, building_size_sqm: e.target.value })}
              />
            </Field>
          </Row>
        </Panel>

        <Panel title="Description">
          <Field label="Short description">
            <textarea
              className={inputCls}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <Field label="Amenities (comma-separated)">
            <input
              className={inputCls}
              value={form.amenities}
              onChange={(e) => setForm({ ...form, amenities: e.target.value })}
              placeholder="wifi, generator, security, pool"
            />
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
