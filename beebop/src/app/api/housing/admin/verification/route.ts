import { NextResponse } from "next/server";
import { requireAdminApiSession } from "@/lib/admin-auth";
import { listOpenCases } from "@/lib/housing/verification";

export async function GET(request: Request) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const cases = await listOpenCases();
  return NextResponse.json({ cases });
}
