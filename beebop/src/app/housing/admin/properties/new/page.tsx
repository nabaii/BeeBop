"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewPropertyPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const data = {
      listing_type: form.get("listing_type"),
      status: form.get("status") ?? "draft",
      title: form.get("title"),
      address: form.get("address"),
      area: form.get("area"),
      city: form.get("city") ?? "Abuja",
      price: Number(form.get("price")),
      price_period: form.get("price_period"),
      bedrooms: Number(form.get("bedrooms")),
      bathrooms: Number(form.get("bathrooms")),
      building_size_sqm: form.get("building_size_sqm") ? Number(form.get("building_size_sqm")) : null,
      plot_size_sqm: form.get("plot_size_sqm") ? Number(form.get("plot_size_sqm")) : null,
      description: form.get("description") ?? null,
      amenities: (form.get("amenities") as string)
        ? (form.get("amenities") as string).split(",").map((s) => s.trim()).filter(Boolean)
        : null,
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

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Add New Property</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core fields */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Core Details</h2>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Listing type" required>
              <select name="listing_type" required className={inputCls}>
                <option value="shortlet">Short-let</option>
                <option value="sale">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
            </Field>
            <Field label="Status" required>
              <select name="status" className={inputCls}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
              </select>
            </Field>
          </div>

          <Field label="Property title" required>
            <input name="title" type="text" required className={inputCls} placeholder="e.g. Luxury 3-Bedroom Apartment, Maitama" />
          </Field>

          <Field label="Full address" required>
            <input name="address" type="text" required className={inputCls} placeholder="e.g. Plot 12, Libreville Street, Maitama, Abuja" />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Area / Neighbourhood" required>
              <input name="area" type="text" required className={inputCls} placeholder="Maitama" />
            </Field>
            <Field label="City" required>
              <input name="city" type="text" defaultValue="Abuja" required className={inputCls} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Price (₦)" required>
              <input name="price" type="number" min="0" step="1000" required className={inputCls} placeholder="120000" />
            </Field>
            <Field label="Price period" required>
              <select name="price_period" required className={inputCls}>
                <option value="per_night">Per night (shortlet)</option>
                <option value="per_year">Per year (rental)</option>
                <option value="total">Total (sale)</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Bedrooms">
              <input name="bedrooms" type="number" min="0" defaultValue="0" className={inputCls} />
            </Field>
            <Field label="Bathrooms">
              <input name="bathrooms" type="number" min="0" defaultValue="0" className={inputCls} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Building size (sqm)">
              <input name="building_size_sqm" type="number" min="0" className={inputCls} />
            </Field>
            <Field label="Plot size (sqm)">
              <input name="plot_size_sqm" type="number" min="0" className={inputCls} />
            </Field>
          </div>
        </div>

        {/* Description + amenities */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Description</h2>

          <Field label="Short description">
            <textarea name="description" rows={3} className={inputCls} placeholder="Brief overview of the property…" />
          </Field>

          <Field label="Amenities (comma-separated)">
            <input name="amenities" type="text" className={inputCls} placeholder="wifi, generator, security, parking, cctv" />
          </Field>
        </div>

        {/* AI Knowledge Document */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">AI Knowledge Document</h2>
          <p className="text-xs text-gray-500">
            This text is injected directly into the AI context for property chats. Include full specs,
            room dimensions, infrastructure details, and neighbourhood info. Leave blank to auto-generate.
          </p>
          <textarea
            name="knowledge_document"
            rows={8}
            className={`${inputCls} font-mono text-xs`}
            placeholder="PROPERTY: ...\nADDRESS: ...\nROOMS:\n- Master bedroom: ..."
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

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-housing-400 focus:border-transparent";

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
