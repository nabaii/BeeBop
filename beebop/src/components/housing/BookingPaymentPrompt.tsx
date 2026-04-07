"use client";

interface BookingPaymentPromptProps {
  paymentUrl: string;
  totalAmount: number;
  bookingReference: string;
  checkIn: string;
  checkOut: string;
}

export default function BookingPaymentPrompt({
  paymentUrl,
  totalAmount,
  bookingReference,
  checkIn,
  checkOut,
}: BookingPaymentPromptProps) {
  return (
    <div className="flex justify-start mb-4 pl-10">
      <div className="bg-white border border-housing-200 rounded-2xl rounded-bl-sm px-5 py-4 max-w-sm shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <div>
            <p className="text-sm font-semibold text-gray-900">Booking {bookingReference}</p>
            <p className="text-xs text-gray-500">
              {formatDate(checkIn)} → {formatDate(checkOut)}
            </p>
          </div>
        </div>
        <div className="text-sm font-bold text-gray-900 mb-3">
          Total: ₦{totalAmount.toLocaleString("en-NG")}
          <span className="text-xs font-normal text-gray-400 ml-1">(incl. service fee)</span>
        </div>
        <a
          href={paymentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="
            flex items-center justify-center gap-2
            w-full px-4 py-2.5 rounded-xl
            bg-housing-500 hover:bg-housing-600
            text-white text-sm font-medium
            transition-colors
          "
        >
          <LockIcon />
          Pay ₦{totalAmount.toLocaleString("en-NG")} securely
        </a>
        <p className="text-xs text-gray-400 text-center mt-2">
          Powered by Paystack · Funds held in escrow until check-in
        </p>
      </div>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function LockIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  );
}
