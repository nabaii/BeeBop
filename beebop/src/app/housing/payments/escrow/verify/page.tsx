"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import type { HousingTransaction } from "@/types/housing";

export default function EscrowVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const { reference } = use(searchParams);
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [tx, setTx] = useState<HousingTransaction | null>(null);

  useEffect(() => {
    if (!reference) {
      setStatus("failed");
      return;
    }
    fetch(`/api/housing/payments/escrow/verify?reference=${reference}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.verified) {
          setTx(data.transaction ?? null);
          setStatus("success");
        } else {
          setStatus("failed");
        }
      })
      .catch(() => setStatus("failed"));
  }, [reference]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center">
        {status === "loading" && (
          <>
            <div className="text-5xl mb-4 animate-pulse">⏳</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Verifying reservation payment…
            </h2>
            <p className="text-sm text-gray-500">
              Holding your funds in BeeBop escrow.
            </p>
          </>
        )}

        {status === "success" && tx && (
          <>
            <div className="text-5xl mb-4">🔒</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Reservation locked in
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              ₦{Number(tx.reservation_amount).toLocaleString("en-NG")} is now held
              in BeeBop escrow. A member of our team will reach out with the next
              step (KYC for {tx.tx_type === "sale_purchase" ? "sale" : "tenancy"}).
            </p>

            <div className="bg-housing-50 border border-housing-200 rounded-xl p-5 text-left mb-6">
              <p className="text-xs font-semibold text-housing-700 uppercase tracking-wide mb-3">
                Transaction Summary
              </p>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span className="text-gray-500">Reference</span>
                  <span className="font-mono font-medium">{tx.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Buyer</span>
                  <span>{tx.buyer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Target amount</span>
                  <span>₦{Number(tx.target_amount).toLocaleString("en-NG")}</span>
                </div>
                <div className="flex justify-between border-t border-housing-200 pt-2 mt-2">
                  <span className="font-semibold">Escrow balance</span>
                  <span className="font-bold text-housing-700">
                    ₦{Number(tx.escrow_balance).toLocaleString("en-NG")}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/housing"
              className="inline-flex items-center gap-2 bg-housing-500 text-white px-6 py-3 rounded-xl text-sm font-medium hover:bg-housing-600 transition-colors"
            >
              Back to BeeBop Housing
            </Link>
          </>
        )}

        {status === "failed" && (
          <>
            <div className="text-5xl mb-4">❌</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Payment not confirmed
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              We couldn&apos;t verify your reservation. If you were charged,
              contact BeeBop with reference: <strong>{reference}</strong>
            </p>
            <Link
              href="/housing"
              className="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-xl text-sm font-medium hover:bg-gray-800 transition-colors"
            >
              Back to Housing
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
