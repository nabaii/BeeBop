import { NextResponse } from "next/server";
import { getCurrentOwner } from "@/lib/housing/owners";

// GET /api/housing/owner/me — returns the current owner (honors dev-skip cookie)
export async function GET() {
  const owner = await getCurrentOwner();
  if (!owner) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  return NextResponse.json({
    userId: owner.userId,
    email: owner.email,
  });
}
