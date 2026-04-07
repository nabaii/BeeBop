"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

interface VerifyResult {
  success: boolean;
  order_reference: string;
  order_id: string;
  total_amount: number;
  delivery_address: string;
  receipt_text: string;
  error?: string;
}

export default function PaymentVerifyPage() {
  return (
    <PageShell>
      <Suspense fallback={<LoadingState />}>
        <PaymentVerifyContent />
      </Suspense>
    </PageShell>
  );
}

function PaymentVerifyContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [result, setResult] = useState<VerifyResult | null>(null);

  useEffect(() => {
    if (!reference) {
      setState("error");
      return;
    }

    fetch(`/api/payments/verify?reference=${encodeURIComponent(reference)}`)
      .then((r) => r.json())
      .then((data: VerifyResult) => {
        if (data.success) {
          setResult(data);
          setState("success");
        } else {
          setState("error");
        }
      })
      .catch(() => setState("error"));
  }, [reference]);

  return (
    <>
      {state === "loading" && <LoadingState />}
      {state === "error" && <ErrorState reference={reference} />}
      {state === "success" && result && <SuccessState result={result} />}
    </>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-md p-8">
        {children}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="text-center">
      <p className="text-gray-600 text-sm animate-pulse">Confirming your payment…</p>
    </div>
  );
}

function ErrorState({ reference }: { reference: string | null }) {
  return (
    <div className="text-center">
      <div className="text-4xl mb-4">❌</div>
      <h2 className="font-semibold text-gray-900 mb-2">Payment not confirmed</h2>
      <p className="text-sm text-gray-500 mb-6">
        {reference
          ? `We couldn't verify payment for order ${reference}. If you completed payment, the BeeBop team will follow up within 30 minutes.`
          : "Invalid payment reference."}
      </p>
      <Link
        href="/chat"
        className="inline-flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-700 font-medium"
      >
        ← Back to chat
      </Link>
    </div>
  );
}

function SuccessState({ result }: { result: VerifyResult }) {
  return (
    <div>
      <div className="text-center mb-6">
        <div className="text-4xl mb-3">✅</div>
        <h2 className="font-semibold text-gray-900 text-lg">Payment confirmed!</h2>
        <p className="text-sm text-gray-500 mt-1">
          Order {result.order_reference} · ₦{result.total_amount.toLocaleString("en-NG")}
        </p>
      </div>

      {/* Receipt */}
      <pre className="bg-gray-50 rounded-xl p-4 text-xs text-gray-700 font-mono whitespace-pre-wrap leading-relaxed mb-6 border border-gray-100">
        {result.receipt_text}
      </pre>

      <div className="space-y-2">
        <Link
          href="/chat"
          className="
            flex items-center justify-center w-full px-4 py-2.5 rounded-xl
            bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium
            transition-colors
          "
        >
          Back to BeeBop chat
        </Link>
      </div>
    </div>
  );
}
