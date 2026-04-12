import { NextResponse } from "next/server";
import { requireOwner, upsertOwnerProfile } from "@/lib/housing/owners";

export async function POST(request: Request) {
  const res = await requireOwner();
  if ("error" in res) return res.error;

  const body = await request.json().catch(() => ({}));
  const display_name = String(body.display_name ?? "").trim();

  if (!display_name) {
    return NextResponse.json({ error: "display_name required" }, { status: 400 });
  }

  const profile = await upsertOwnerProfile({
    userId: res.owner.userId,
    display_name,
    phone: body.phone ? String(body.phone) : undefined,
    legal_name: body.legal_name ? String(body.legal_name) : undefined,
  });

  if (!profile) {
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }

  return NextResponse.json({ profile });
}

export async function GET() {
  const res = await requireOwner();
  if ("error" in res) return res.error;

  return NextResponse.json({ owner: res.owner });
}
