import { createRoommateProfile, listRoommateProfiles } from "@/lib/housing/student";
import { getOrCreateAnonSessionId } from "@/lib/housing/conversations";
import type {
  RoommateCleanliness,
  RoommateSleepSchedule,
} from "@/types/housing";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const campus_id = searchParams.get("campus_id");
  if (!campus_id) {
    return Response.json({ error: "campus_id is required" }, { status: 400 });
  }
  const profiles = await listRoommateProfiles({ campus_id });
  return Response.json({ profiles });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | {
        campus_id?: string;
        display_name?: string;
        gender?: "male" | "female" | "other";
        year_of_study?: number;
        course?: string;
        budget_max?: number;
        sleep_schedule?: RoommateSleepSchedule;
        cleanliness?: RoommateCleanliness;
        smoker?: boolean;
        interests?: string[];
        bio?: string;
        contact_phone?: string;
        contact_email?: string;
      }
    | null;

  if (!body?.campus_id || !body?.display_name) {
    return Response.json(
      { error: "campus_id and display_name are required" },
      { status: 400 }
    );
  }

  const anonSessionId = await getOrCreateAnonSessionId();
  const profile = await createRoommateProfile({
    anon_session_id: anonSessionId,
    campus_id: body.campus_id,
    display_name: body.display_name,
    gender: body.gender,
    year_of_study: body.year_of_study,
    course: body.course,
    budget_max: body.budget_max,
    sleep_schedule: body.sleep_schedule,
    cleanliness: body.cleanliness,
    smoker: body.smoker,
    interests: body.interests,
    bio: body.bio,
    contact_phone: body.contact_phone,
    contact_email: body.contact_email,
  });

  if (!profile) {
    return Response.json({ error: "Failed to create profile" }, { status: 500 });
  }
  return Response.json({ profile });
}
