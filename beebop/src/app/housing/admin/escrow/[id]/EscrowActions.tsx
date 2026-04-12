"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { HousingTxStage, HousingTxType } from "@/types/housing";

const NEXT_STAGE_OPTIONS: HousingTxStage[] = [
  "reservation_paid",
  "kyc_pending",
  "kyc_verified",
  "legal_review",
  "deposit_pending",
  "deposit_paid",
  "agreement_pending",
  "final_payment_pending",
  "perfection",
  "completed",
  "cancelled",
];

export default function EscrowActions({
  transactionId,
  currentStage,
  txType,
}: {
  transactionId: string;
  currentStage: HousingTxStage;
  txType: HousingTxType;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toStage, setToStage] = useState<HousingTxStage>(currentStage);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  async function advance() {
    setError(null);
    const res = await fetch(`/api/housing/admin/escrow/${transactionId}/advance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to_stage: toStage,
        public_note: note || undefined,
        amount: amount ? Number(amount) : undefined,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed");
      return;
    }
    startTransition(() => router.refresh());
  }

  async function release() {
    setError(null);
    const res = await fetch(`/api/housing/admin/escrow/${transactionId}/release`, {
      method: "POST",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed");
      return;
    }
    startTransition(() => router.refresh());
  }

  async function refund() {
    setError(null);
    const reason = window.prompt("Reason for refund?");
    if (!reason) return;
    const res = await fetch(`/api/housing/admin/escrow/${transactionId}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed");
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-3">Advance stage</h2>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          value={toStage}
          onChange={(e) => setToStage(e.target.value as HousingTxStage)}
        >
          {NEXT_STAGE_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <input
          placeholder="Amount (optional)"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
        <input
          placeholder="Note for parties"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm md:col-span-2"
        />
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <button
          onClick={advance}
          disabled={pending}
          className="bg-housing-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-housing-600 disabled:opacity-50"
        >
          Advance stage
        </button>
        <button
          onClick={release}
          disabled={pending}
          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
        >
          Release escrow → completed
        </button>
        <button
          onClick={refund}
          disabled={pending}
          className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700 disabled:opacity-50"
        >
          Refund buyer
        </button>
      </div>

      <p className="text-xs text-gray-400 mt-2">
        Flow: {txType === "sale_purchase" ? "Sale" : "Rent"}. Stages advance in
        order. Both parties get SMS + WhatsApp notifications when the stage
        changes.
      </p>

      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
