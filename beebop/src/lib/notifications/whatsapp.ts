/**
 * Send a WhatsApp message via the Twilio API.
 * Silently skips if Twilio credentials are not configured.
 *
 * To use in production:
 *  1. Set up a WhatsApp-enabled Twilio number (or use the sandbox for dev).
 *  2. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM.
 *     TWILIO_WHATSAPP_FROM should be "whatsapp:+XXXXXXXXXXX"
 */

function normaliseToWA(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return `whatsapp:+${digits}`;
  if (digits.startsWith("0")) return `whatsapp:+234${digits.slice(1)}`;
  return `whatsapp:+${digits}`;
}

export async function sendWhatsApp(phone: string, message: string): Promise<void> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    console.warn("[whatsapp] Twilio credentials not set — skipping WhatsApp");
    return;
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${credentials}`,
      },
      body: new URLSearchParams({
        From: from,
        To: normaliseToWA(phone),
        Body: message,
      }).toString(),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error("[whatsapp] send failed:", res.status, body);
    }
  } catch (err) {
    console.error("[whatsapp] send error:", err);
  }
}
