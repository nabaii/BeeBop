"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ListingType, VerificationStatus } from "@/types/housing";

interface Props {
  listingId: string;
  listingType: ListingType;
  disabled: boolean;
  currentStatus: VerificationStatus;
}

export default function SubmitForVerificationButton({
  listingId,
  listingType,
  disabled,
  currentStatus,
}: Props) {
  const router = useRouter();
  const [tier, setTier] = useState<"silver" | "gold">(
    listingType === "sale" ? "gold" : "silver"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setLoading(true);
    setError("");
    const res = await fetch(`/api/housing/owner/listings/${listingId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_tier: tier }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(json.error ?? "Submission failed.");
      setLoading(false);
      return;
    }

    router.refresh();
    setLoading(false);
  }

  if (currentStatus === "pending" || currentStatus === "in_review") {
    return (
      <span className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full">
        Verification {currentStatus === "pending" ? "submitted" : "in progress"}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {listingType === "sale" && (
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as "silver" | "gold")}
          className="border border-gray-300 rounded-md px-2 py-1.5 text-xs"
        >
          <option value="silver">Silver (visit only)</option>
          <option value="gold">Gold (title + custody)</option>
        </select>
      )}
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || loading}
        className="bg-housing-500 hover:bg-housing-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
      >
        {loading ? "Submitting…" : "Submit for verification"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
