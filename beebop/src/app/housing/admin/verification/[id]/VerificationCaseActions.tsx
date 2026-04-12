"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TrustTier, VerificationCheckStatus } from "@/types/housing";

type Props =
  | {
      mode: "check";
      caseId: string;
      checkType: string;
      label: string;
      required: boolean;
      currentStatus: VerificationCheckStatus;
      currentSummary: string;
    }
  | {
      mode: "resolve";
      caseId: string;
      targetTier: TrustTier;
    };

const STATUS_OPTIONS: VerificationCheckStatus[] = [
  "pending",
  "in_progress",
  "passed",
  "failed",
  "waived",
];

export default function VerificationCaseActions(props: Props) {
  if (props.mode === "check") return <CheckRow {...props} />;
  return <ResolvePanel {...props} />;
}

function CheckRow({
  caseId,
  checkType,
  label,
  required,
  currentStatus,
  currentSummary,
}: Extract<Props, { mode: "check" }>) {
  const router = useRouter();
  const [status, setStatus] = useState<VerificationCheckStatus>(currentStatus);
  const [summary, setSummary] = useState(currentSummary);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/housing/admin/verification/${caseId}/checks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ check_type: checkType, status, summary }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) setError(json.error ?? "Save failed.");
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="px-5 py-3 flex items-start gap-3">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-800">
          {label}{" "}
          {required && <span className="text-red-500 text-xs">required</span>}
        </p>
        <input
          className="w-full mt-1 text-xs text-gray-600 border border-gray-200 rounded px-2 py-1"
          placeholder="Note / finding (optional)"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
      </div>
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as VerificationCheckStatus)}
        className="text-xs border border-gray-300 rounded px-2 py-1"
      >
        {STATUS_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="text-xs bg-gray-900 hover:bg-gray-800 text-white font-medium px-3 py-1.5 rounded disabled:opacity-50"
      >
        {saving ? "…" : "Save"}
      </button>
    </div>
  );
}

function ResolvePanel({
  caseId,
  targetTier,
}: Extract<Props, { mode: "resolve" }>) {
  const router = useRouter();
  const [tier, setTier] = useState<TrustTier>(targetTier);
  const [summary, setSummary] = useState("");
  const [publicNote, setPublicNote] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function promote() {
    if (!summary.trim() || !publicNote.trim()) {
      setError("Fill in summary and public note.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch(`/api/housing/admin/verification/${caseId}/promote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "promote",
        target_tier: tier,
        summary,
        public_note: publicNote,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Promotion failed.");
      setLoading(false);
      return;
    }
    router.refresh();
    router.push("/housing/admin/verification");
  }

  async function reject() {
    if (!rejectReason.trim()) {
      setError("Rejection reason required.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch(`/api/housing/admin/verification/${caseId}/promote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject", reason: rejectReason }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Rejection failed.");
      setLoading(false);
      return;
    }
    router.refresh();
    router.push("/housing/admin/verification");
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 text-sm">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Promote to
        </label>
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as TrustTier)}
          className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-sm"
        >
          <option value="silver">Silver</option>
          <option value="gold">Gold</option>
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Internal summary
        </label>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={2}
          className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-xs"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Public trust note
        </label>
        <textarea
          value={publicNote}
          onChange={(e) => setPublicNote(e.target.value)}
          rows={2}
          className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-xs"
          placeholder="Shown to buyers on the listing card."
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button
        type="button"
        onClick={promote}
        disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 rounded-md text-sm disabled:opacity-50"
      >
        {loading ? "Working…" : `Promote to ${tier}`}
      </button>

      <div className="pt-3 border-t border-gray-100">
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Or reject with reason
        </label>
        <textarea
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          rows={2}
          className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-xs"
        />
        <button
          type="button"
          onClick={reject}
          disabled={loading}
          className="mt-2 w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-md text-sm disabled:opacity-50"
        >
          Reject case
        </button>
      </div>
    </div>
  );
}
