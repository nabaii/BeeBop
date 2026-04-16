import { listCampuses } from "@/lib/housing/student";

// GET /api/housing/student/campuses — list all supported campuses
export async function GET() {
  const campuses = await listCampuses();
  return Response.json({ campuses });
}
