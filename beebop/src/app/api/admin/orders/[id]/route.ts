import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminApiSession } from "@/lib/admin-auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdminApiSession(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const supabase = createAdminClient();

  const [orderRes, sourcingRes] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .eq("id", id)
      .single(),
    supabase
      .from("order_sourcing")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (orderRes.error || !orderRes.data) {
    return Response.json({ error: "Order not found" }, { status: 404 });
  }

  return Response.json({
    order: orderRes.data,
    sourcing: sourcingRes.data ?? null,
  });
}
