export const ADMIN_SESSION_COOKIE = "bbp_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;

const SESSION_VERSION = 1;
const SESSION_SCOPE = "admin";

interface AdminSessionPayload {
  v: number;
  scope: typeof SESSION_SCOPE;
  iat: number;
  exp: number;
}

function getAdminSecret(): string {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SECRET is not set");
  }

  return secret;
}

function utf8ToBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function utf8ToArrayBuffer(value: string): ArrayBuffer {
  return Uint8Array.from(utf8ToBytes(value)).buffer;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const normalized = padded + "=".repeat((4 - (padded.length % 4 || 4)) % 4);
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

function stringToBase64Url(value: string): string {
  return bytesToBase64Url(utf8ToBytes(value));
}

function base64UrlToString(value: string): string {
  return new TextDecoder().decode(base64UrlToBytes(value));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let diff = 0;

  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return diff === 0;
}

async function sign(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    utf8ToArrayBuffer(getAdminSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign("HMAC", key, utf8ToArrayBuffer(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

function parseCookieHeader(cookieHeader: string | null | undefined): Record<string, string> {
  if (!cookieHeader) return {};

  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const separatorIndex = part.indexOf("=");
      if (separatorIndex === -1) return acc;

      const key = part.slice(0, separatorIndex).trim();
      const value = part.slice(separatorIndex + 1).trim();
      if (!key) return acc;

      acc[key] = decodeURIComponent(value);
      return acc;
    }, {});
}

function isValidPayload(value: unknown): value is AdminSessionPayload {
  if (!value || typeof value !== "object") return false;

  const payload = value as Partial<AdminSessionPayload>;

  return (
    payload.v === SESSION_VERSION &&
    payload.scope === SESSION_SCOPE &&
    typeof payload.iat === "number" &&
    typeof payload.exp === "number"
  );
}

export async function createAdminSessionToken(now = Date.now()): Promise<string> {
  const issuedAt = Math.floor(now / 1000);
  const payload: AdminSessionPayload = {
    v: SESSION_VERSION,
    scope: SESSION_SCOPE,
    iat: issuedAt,
    exp: issuedAt + ADMIN_SESSION_TTL_SECONDS,
  };

  const encodedPayload = stringToBase64Url(JSON.stringify(payload));
  const signature = await sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export async function verifyAdminSessionToken(
  token: string | null | undefined,
  now = Date.now()
): Promise<AdminSessionPayload | null> {
  if (!token) return null;

  const [encodedPayload, signature, ...rest] = token.split(".");

  if (!encodedPayload || !signature || rest.length > 0) {
    return null;
  }

  const expectedSignature = await sign(encodedPayload);
  if (!constantTimeEqual(signature, expectedSignature)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlToString(encodedPayload)) as unknown;

    if (!isValidPayload(payload)) {
      return null;
    }

    const nowSeconds = Math.floor(now / 1000);
    if (payload.exp <= nowSeconds) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function hasAdminSession(cookieHeader: string | null | undefined): Promise<boolean> {
  const cookiesMap = parseCookieHeader(cookieHeader);
  const token = cookiesMap[ADMIN_SESSION_COOKIE];

  return (await verifyAdminSessionToken(token)) !== null;
}
