"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";

interface BookingSummary {
  id: string;
  property_id: string;
  guest_name: string;
  check_in: string;
  check_out: string;
  nights: number;
  total_amount: number;
  status: string;
}

export default function HousingPaymentVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const { reference } = use(searchParams);
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [booking, setBooking] = useState<BookingSummary | null>(null);

  useEffect(() => {
    if (!reference) {
      setStatus("failed");
      return;
    }

    fetch(`/api/housing/payments/verify?reference=${reference}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.verified) {
          setBooking(data.booking ?? null);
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
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Verifying payment…</h2>
            <p className="text-sm text-gray-500">Please wait while we confirm your booking.</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Booking confirmed!</h2>
            <p className="text-sm text-gray-500 mb-6">
              Your payment was successful and your booking is held in BeeBop escrow.
              Our team will share host contact details and check-in instructions shortly.
            </p>

            {booking && (
              <div className="bg-housing-50 border border-housing-200 rounded-xl p-5 text-left mb-6">
                <p className="text-xs font-semibold text-housing-700 uppercase tracking-wide mb-3">
                  Booking Summary
                </p>
                <div className="space-y-2 text-sm text-gray-700">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Reference</span>
                    <span className="font-mono font-medium">{reference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Guest</span>
                    <span>{booking.guest_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Check-in</span>
                    <span>{formatDate(booking.check_in)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Check-out</span>
                    <span>{formatDate(booking.check_out)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Nights</span>
                    <span>{booking.nights}</span>
                  </div>
                  <div className="flex justify-between border-t border-housing-200 pt-2 mt-2">
                    <span className="font-semibold">Total paid</span>
                    <span className="font-bold text-housing-700">
                      ₦{booking.total_amount.toLocaleString("en-NG")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-gray-400 mb-6">
              Keep this reference handy — your funds are held in BeeBop escrow
              until check-in is confirmed.
            </p>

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
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment not confirmed</h2>
            <p className="text-sm text-gray-500 mb-6">
              We couldn&apos;t verify your payment. If you were charged, please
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

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
