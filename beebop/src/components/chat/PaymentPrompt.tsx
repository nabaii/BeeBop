"use client";

interface PaymentPromptProps {
  paymentUrl: string;
  totalAmount: number;
  orderReference: string;
}

/**
 * Rendered inline in the chat when a place_order succeeds and a Paystack
 * payment URL is available. Sits just below the assistant's last message.
 */
export default function PaymentPrompt({
  paymentUrl,
  totalAmount,
  orderReference,
}: PaymentPromptProps) {
  return (
    <div className="flex justify-start mb-4 pl-10">
      <div className="bg-white border border-brand-200 rounded-2xl rounded-bl-sm px-5 py-4 max-w-sm shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🧾</span>
          <div>
            <p className="text-sm font-semibold text-gray-900">
              Order {orderReference}
            </p>
            <p className="text-xs text-gray-500">
              Total: ₦{totalAmount.toLocaleString("en-NG")}
            </p>
          </div>
        </div>
        <a
          href={paymentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="
            flex items-center justify-center gap-2
            w-full px-4 py-2.5 rounded-xl
            bg-brand-500 hover:bg-brand-600
            text-white text-sm font-medium
            transition-colors
          "
        >
          <LockIcon />
          Pay ₦{totalAmount.toLocaleString("en-NG")} securely
        </a>
        <p className="text-xs text-gray-400 text-center mt-2">
          Powered by Paystack · SSL secured
        </p>
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
  );
}
