import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  hasAdminSession,
} from "@/lib/admin-session";

export { ADMIN_SESSION_COOKIE } from "@/lib/admin-session";

export async function requireAdminApiSession(request: Request): Promise<Response | null> {
  const authorized = await hasAdminSession(request.headers.get("cookie"));

  if (authorized) return null;

  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

export async function setAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const token = await createAdminSessionToken();

  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: "/",
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
