import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentOwner, upsertOwnerProfile } from "@/lib/housing/owners";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "BeeBop Owner Portal" };

export default async function OwnerPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const owner = await getCurrentOwner();
  if (!owner) redirect("/housing/owner/login");

  // First-time signed-in users without a housing_owner_profile get a minimal one
  // seeded from their auth profile (display_name falls back to email local-part).
  if (!owner.profile) {
    const fallbackName =
      (owner.email ?? "").split("@")[0] || "BeeBop Owner";
    await upsertOwnerProfile({
      userId: owner.userId,
      display_name: fallbackName,
    });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/housing" className="font-bold text-housing-600 text-xl">
            BeeBop
          </Link>
          <span className="text-gray-300">|</span>
          <span className="text-sm font-semibold text-gray-900">Owner portal</span>
          <span className="text-gray-300">|</span>
          <Link href="/housing/owner" className="text-sm text-gray-600 hover:text-gray-900">
            Listings
          </Link>
          <Link
            href="/housing/owner/listings/new"
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Add listing
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500">{owner.email}</span>
          <SignOutButton />
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}

function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        const supabase = await createClient();
        await supabase.auth.signOut();
        redirect("/housing/owner/login");
      }}
    >
      <button
        type="submit"
        className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        Sign out
      </button>
    </form>
  );
}
