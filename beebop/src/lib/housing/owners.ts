import { cookies } from "next/headers";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { HousingOwnerProfile } from "@/types/housing";

const DEV_SKIP_COOKIE = "beebop_dev_owner";

async function getDevSkipOwner(): Promise<CurrentOwner | null> {
  if (process.env.NODE_ENV === "production") return null;
  const store = await cookies();
  const devUserId = store.get(DEV_SKIP_COOKIE)?.value;
  if (!devUserId) return null;
  return {
    userId: devUserId,
    email: "dev-skip@beebop.local",
    profile: {
      id: devUserId,
      display_name: "Dev Skip Owner",
      phone: null,
      legal_name: null,
      role: "individual",
      kyc_status: "unverified",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as unknown as HousingOwnerProfile,
  };
}

export interface CurrentOwner {
  userId: string;
  email: string | null;
  profile: HousingOwnerProfile | null;
}

/** Returns the authenticated owner + their housing owner profile, or null if not signed in. */
export async function getCurrentOwner(): Promise<CurrentOwner | null> {
  const devOwner = await getDevSkipOwner();
  if (devOwner) return devOwner;

  let supabase;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return null;
  }

  let user;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    return null;
  }

  if (!user) return null;

  const { data: profile } = await supabase
    .from("housing_owner_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as HousingOwnerProfile | null) ?? null,
  };
}

/** Upsert an owner profile for the current user (used during onboarding). */
export async function upsertOwnerProfile(input: {
  userId: string;
  display_name: string;
  phone?: string;
  legal_name?: string;
}): Promise<HousingOwnerProfile | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("housing_owner_profiles")
    .upsert(
      {
        id: input.userId,
        display_name: input.display_name,
        phone: input.phone ?? null,
        legal_name: input.legal_name ?? null,
      },
      { onConflict: "id" }
    )
    .select()
    .maybeSingle();

  if (error) {
    console.error("[upsertOwnerProfile]", error.message);
    return null;
  }

  return data as HousingOwnerProfile;
}

/** Returns an unauthorized Response if the caller is not a signed-in owner. */
export async function requireOwner(): Promise<
  { owner: CurrentOwner } | { error: Response }
> {
  const owner = await getCurrentOwner();
  if (!owner) {
    return {
      error: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { owner };
}
