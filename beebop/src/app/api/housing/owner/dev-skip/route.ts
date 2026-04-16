import { NextResponse } from "next/server";
import { cookies } from "next/headers";

// POST /api/housing/owner/dev-skip
// Dev-only bypass: sets a cookie that `getCurrentOwner` recognizes as a
// synthetic owner so the portal UI is navigable without hitting Supabase.
// Note: downstream DB writes (saving listings, rooms) still require a working
// Supabase connection — this only unlocks the UI.
export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Disabled in production" }, { status: 403 });
  }

  const store = await cookies();
  // Fixed UUID so repeated skips map to the same synthetic owner.
  const devUserId = "00000000-0000-4000-8000-00000000dev0";
  store.set("beebop_dev_owner", devUserId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return NextResponse.json({ ok: true });
}
