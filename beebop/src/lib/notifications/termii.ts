const TERMII_BASE = "https://api.ng.termii.com/api";

/**
 * Normalise a Nigerian phone number to the 234XXXXXXXXXX format
 * that Termii expects.
 *   08012345678  →  2348012345678
 *   +2348012345678 →  2348012345678
 */
function normalisePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}

/**
 * Send an SMS via Termii.
 * Silently skips if TERMII_API_KEY is not configured (dev mode).
 */
export async function sendSMS(phone: string, message: string): Promise<void> {
  const apiKey = process.env.TERMII_API_KEY;
  if (!apiKey) {
    console.warn("[termii] TERMII_API_KEY not set — skipping SMS");
    return;
  }

  try {
    const res = await fetch(`${TERMII_BASE}/sms/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        to: normalisePhone(phone),
        from: process.env.TERMII_SENDER_ID ?? "BeeBop",
        sms: message,
        type: "plain",
        channel: "generic",
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error("[termii] SMS failed:", res.status, body);
    }
  } catch (err) {
    console.error("[termii] SMS error:", err);
  }
}
