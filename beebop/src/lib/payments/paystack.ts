import type { PaystackInitResponse, PaystackVerifyResponse } from "@/types";
import { createHmac } from "crypto";

const PAYSTACK_BASE = "https://api.paystack.co";

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
}

async function paystackFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${PAYSTACK_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const json = (await res.json()) as { status: boolean; data: T; message?: string };
  if (!res.ok || !json.status) {
    throw new Error(`Paystack error: ${json.message ?? res.statusText}`);
  }
  return json.data;
}

/**
 * Initialize a Paystack transaction.
 * @param email    Customer email (required by Paystack)
 * @param amountNgn  Amount in Naira — will be converted to kobo internally
 * @param reference  Unique order reference (e.g. BBP-ABC123)
 * @param metadata   Arbitrary key-value pairs stored against the transaction
 * @param callbackUrl  Where Paystack redirects after payment
 */
export async function initializeTransaction(params: {
  email: string;
  amountNgn: number;
  reference: string;
  metadata?: Record<string, unknown>;
  callbackUrl: string;
}): Promise<PaystackInitResponse> {
  return paystackFetch<PaystackInitResponse>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amountNgn * 100), // NGN → kobo
      reference: params.reference,
      metadata: params.metadata,
      callback_url: params.callbackUrl,
      currency: "NGN",
    }),
  });
}

/**
 * Verify a Paystack transaction by reference.
 * Call this after the user is redirected back from the Paystack payment page.
 */
export async function verifyTransaction(
  reference: string
): Promise<PaystackVerifyResponse> {
  const data = await paystackFetch<{
    status: string;
    reference: string;
    amount: number;
    paid_at: string;
    metadata?: Record<string, unknown>;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);

  return {
    status: data.status as PaystackVerifyResponse["status"],
    reference: data.reference,
    amount: data.amount,
    paid_at: data.paid_at,
    metadata: data.metadata,
  };
}

/**
 * Verify a Paystack webhook HMAC-SHA512 signature.
 * Always validate before processing any webhook event.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return false;
  const expected = createHmac("sha512", key)
    .update(rawBody)
    .digest("hex");
  return expected === signature;
}
