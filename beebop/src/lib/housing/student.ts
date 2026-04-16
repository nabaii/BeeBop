import { createAdminClient } from "@/lib/supabase/admin";
import type {
  HousingCampus,
  HousingProperty,
  HousingRoommateProfile,
  HousingStudentUnit,
  RoommateCleanliness,
  RoommateSleepSchedule,
  StudentRoom,
  StudentRoomInput,
  StudentRoomType,
  StudentUnitType,
} from "@/types/housing";

// ─── Campuses ────────────────────────────────────────────────────────────────

export async function listCampuses(): Promise<HousingCampus[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("housing_campuses")
    .select("*")
    .order("name", { ascending: true });
  return (data as HousingCampus[]) ?? [];
}

export async function getCampusByCode(code: string): Promise<HousingCampus | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("housing_campuses")
    .select("*")
    .eq("short_code", code)
    .maybeSingle();
  return (data as HousingCampus) ?? null;
}

export async function getCampus(id: string): Promise<HousingCampus | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("housing_campuses")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as HousingCampus) ?? null;
}

// ─── Student listings ────────────────────────────────────────────────────────

export interface StudentListing extends HousingProperty {
  unit?: HousingStudentUnit | null;
  campus?: HousingCampus | null;
}

export interface StudentListingFilters {
  campus_id?: string;
  room_type?: StudentRoomType;
  max_price?: number;
  furnished?: boolean;
  gender_policy?: "male" | "female" | "mixed";
  limit?: number;
}

export async function listStudentListings(
  filters: StudentListingFilters = {}
): Promise<StudentListing[]> {
  const supabase = createAdminClient();

  let q = supabase
    .from("housing_properties")
    .select(
      "*, housing_student_units!inner(*), housing_campuses:housing_student_units(housing_campuses(*))"
    )
    .eq("listing_type", "student")
    .eq("status", "active")
    .in("trust_tier", ["silver", "gold"])
    .eq("verification_status", "verified");

  if (filters.max_price) q = q.lte("price", filters.max_price);
  if (filters.limit) q = q.limit(filters.limit);

  const { data, error } = await q;
  if (error) {
    console.error("[listStudentListings]", error.message);
    return [];
  }

  const listings = (data ?? []) as unknown as Array<
    HousingProperty & {
      housing_student_units?: HousingStudentUnit[] | HousingStudentUnit;
    }
  >;

  // Gather campus ids for a second fetch
  const units = listings
    .map((l) => toUnit(l.housing_student_units))
    .filter((u): u is HousingStudentUnit => !!u);

  const campusIds = Array.from(new Set(units.map((u) => u.campus_id)));
  let campuses: HousingCampus[] = [];
  if (campusIds.length) {
    const { data: cdata } = await supabase
      .from("housing_campuses")
      .select("*")
      .in("id", campusIds);
    campuses = (cdata as HousingCampus[]) ?? [];
  }
  const campusById = new Map(campuses.map((c) => [c.id, c]));

  return listings
    .map((l) => {
      const unit = toUnit(l.housing_student_units);
      if (!unit) return null;
      if (filters.campus_id && unit.campus_id !== filters.campus_id) return null;
      if (filters.room_type && unit.room_type !== filters.room_type) return null;
      if (filters.furnished !== undefined && unit.furnished !== filters.furnished)
        return null;
      if (filters.gender_policy && unit.gender_policy !== filters.gender_policy)
        return null;
      return {
        ...(l as HousingProperty),
        unit,
        campus: campusById.get(unit.campus_id) ?? null,
      } as StudentListing;
    })
    .filter((x): x is StudentListing => x !== null);
}

function toUnit(
  u: HousingStudentUnit | HousingStudentUnit[] | undefined
): HousingStudentUnit | null {
  if (!u) return null;
  return Array.isArray(u) ? (u[0] ?? null) : u;
}

// ─── Roommate matching ───────────────────────────────────────────────────────

export interface RoommateFilters {
  campus_id: string;
  gender?: "male" | "female" | "other";
  sleep_schedule?: RoommateSleepSchedule;
  cleanliness?: RoommateCleanliness;
  budget_max?: number;
}

export async function listRoommateProfiles(
  filters: RoommateFilters
): Promise<HousingRoommateProfile[]> {
  const supabase = createAdminClient();
  let q = supabase
    .from("housing_roommate_profiles")
    .select("*")
    .eq("campus_id", filters.campus_id)
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(50);

  if (filters.gender) q = q.eq("gender", filters.gender);
  if (filters.sleep_schedule) q = q.eq("sleep_schedule", filters.sleep_schedule);
  if (filters.cleanliness) q = q.eq("cleanliness", filters.cleanliness);
  if (filters.budget_max) q = q.lte("budget_max", filters.budget_max);

  const { data } = await q;
  return (data as HousingRoommateProfile[]) ?? [];
}

export interface CreateRoommateInput {
  anon_session_id?: string | null;
  buyer_id?: string | null;
  campus_id: string;
  display_name: string;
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

export async function createRoommateProfile(
  input: CreateRoommateInput
): Promise<HousingRoommateProfile | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("housing_roommate_profiles")
    .insert({
      anon_session_id: input.anon_session_id ?? null,
      buyer_id: input.buyer_id ?? null,
      campus_id: input.campus_id,
      display_name: input.display_name,
      gender: input.gender ?? null,
      year_of_study: input.year_of_study ?? null,
      course: input.course ?? null,
      budget_max: input.budget_max ?? null,
      sleep_schedule: input.sleep_schedule ?? null,
      cleanliness: input.cleanliness ?? null,
      smoker: input.smoker ?? false,
      interests: input.interests ?? null,
      bio: input.bio ?? null,
      contact_phone: input.contact_phone ?? null,
      contact_email: input.contact_email ?? null,
      published: true,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error("[createRoommateProfile]", error.message);
    return null;
  }
  return data as HousingRoommateProfile;
}

/**
 * Simple compatibility score for ranking roommate candidates.
 * Higher = better match. Purely heuristic at MVP scale.
 */
export function scoreRoommateMatch(
  seeker: Partial<HousingRoommateProfile>,
  candidate: HousingRoommateProfile
): number {
  let score = 0;
  if (seeker.gender && candidate.gender === seeker.gender) score += 3;
  if (seeker.sleep_schedule && candidate.sleep_schedule === seeker.sleep_schedule)
    score += 2;
  if (seeker.cleanliness && candidate.cleanliness === seeker.cleanliness) score += 2;
  if (seeker.smoker === candidate.smoker) score += 1;
  if (seeker.year_of_study && candidate.year_of_study === seeker.year_of_study)
    score += 1;
  if (
    seeker.budget_max &&
    candidate.budget_max &&
    Math.abs(Number(seeker.budget_max) - Number(candidate.budget_max)) <= 100_000
  ) {
    score += 2;
  }
  if (seeker.interests && candidate.interests) {
    const overlap = seeker.interests.filter((i) => candidate.interests?.includes(i));
    score += overlap.length;
  }
  return score;
}

// ─── Student room inventory ──────────────────────────────────────────────────

/** Human-readable labels for unit types */
export const UNIT_TYPE_LABELS: Record<StudentUnitType, string> = {
  studio: "Studio / Single",
  two_man: "2-Man Room",
  three_man: "3-Man Room",
  four_man: "4-Man Room",
  five_man: "5-Man Room",
  six_man: "6-Man Room",
};

/** Default bed count per unit type */
export const UNIT_TYPE_BEDS: Record<StudentUnitType, number> = {
  studio: 1,
  two_man: 2,
  three_man: 3,
  four_man: 4,
  five_man: 5,
  six_man: 6,
};

/** All unit types in display order */
export const ALL_UNIT_TYPES: StudentUnitType[] = [
  "studio",
  "two_man",
  "three_man",
  "four_man",
  "five_man",
  "six_man",
];

/**
 * Fetch all rooms for a student property.
 */
export async function listRoomsForProperty(
  propertyId: string
): Promise<StudentRoom[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("housing_student_rooms")
    .select("*")
    .eq("property_id", propertyId)
    .order("unit_type")
    .order("label");

  if (error) {
    console.error("[listRoomsForProperty]", error.message);
    return [];
  }
  return (data ?? []) as StudentRoom[];
}

/**
 * Bulk upsert rooms for a student property.
 * Deletes old rooms first, then inserts new ones — atomic replace.
 */
export async function upsertRoomsForProperty(
  propertyId: string,
  rooms: StudentRoomInput[]
): Promise<StudentRoom[]> {
  const supabase = createAdminClient();

  // Delete existing rooms
  const { error: delErr } = await supabase
    .from("housing_student_rooms")
    .delete()
    .eq("property_id", propertyId);

  if (delErr) {
    console.error("[upsertRoomsForProperty] delete", delErr.message);
    return [];
  }

  if (rooms.length === 0) return [];

  // Insert new rooms
  const rows = rooms.map((r) => ({
    property_id: propertyId,
    unit_type: r.unit_type,
    label: r.label || null,
    total_beds: r.total_beds,
    beds_available: r.beds_available,
    price_per_bed: r.price_per_bed ?? null,
    notes: r.notes || null,
  }));

  const { data, error } = await supabase
    .from("housing_student_rooms")
    .insert(rows)
    .select();

  if (error) {
    console.error("[upsertRoomsForProperty] insert", error.message);
    return [];
  }
  return (data ?? []) as StudentRoom[];
}

/**
 * Delete all rooms for a property.
 */
export async function deleteRoomsForProperty(
  propertyId: string
): Promise<boolean> {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("housing_student_rooms")
    .delete()
    .eq("property_id", propertyId);
  return !error;
}

/**
 * Aggregate summary of room inventory by unit type.
 */
export interface RoomInventorySummary {
  unit_type: StudentUnitType;
  label: string;
  room_count: number;
  total_beds: number;
  beds_available: number;
}

export async function getRoomInventorySummary(
  propertyId: string
): Promise<{ byType: RoomInventorySummary[]; totalRooms: number; totalBeds: number; totalAvailable: number }> {
  const rooms = await listRoomsForProperty(propertyId);

  const byTypeMap = new Map<StudentUnitType, RoomInventorySummary>();

  for (const r of rooms) {
    const existing = byTypeMap.get(r.unit_type);
    if (existing) {
      existing.room_count += 1;
      existing.total_beds += r.total_beds;
      existing.beds_available += r.beds_available;
    } else {
      byTypeMap.set(r.unit_type, {
        unit_type: r.unit_type,
        label: UNIT_TYPE_LABELS[r.unit_type],
        room_count: 1,
        total_beds: r.total_beds,
        beds_available: r.beds_available,
      });
    }
  }

  const byType = ALL_UNIT_TYPES
    .filter((t) => byTypeMap.has(t))
    .map((t) => byTypeMap.get(t)!);

  return {
    byType,
    totalRooms: rooms.length,
    totalBeds: rooms.reduce((s, r) => s + r.total_beds, 0),
    totalAvailable: rooms.reduce((s, r) => s + r.beds_available, 0),
  };
}
