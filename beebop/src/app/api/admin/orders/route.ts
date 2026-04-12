import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApiSession } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const limit = Number(searchParams.get("limit") ?? 50);

  const supabase = createAdminClient();

  let query = supabase
    .from("orders")
    .select("id, payment_reference, items, total_amount, status, delivery_address, delivery_date, customer_phone, customer_email, created_at, paid_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ orders: data });
}
