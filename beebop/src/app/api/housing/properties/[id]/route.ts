import { getPropertyById } from "@/lib/housing/properties";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const property = await getPropertyById(id, true);

  if (!property) {
    return Response.json({ error: "Property not found" }, { status: 404 });
  }

  return Response.json({ property });
}
