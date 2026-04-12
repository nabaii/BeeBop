import Link from "next/link";
import { clearAdminSessionCookie } from "@/lib/admin-auth";

export const metadata = { title: "BeeBop Housing Admin" };

export default function HousingAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-bold text-housing-600 text-xl">H</span>
          <span className="font-semibold text-gray-900">BeeBop Housing Admin</span>
          <span className="text-gray-300">|</span>
          <Link href="/housing/admin" className="text-sm text-gray-600 hover:text-gray-900">
            Properties
          </Link>
          <Link href="/housing/admin/properties/new" className="text-sm text-gray-600 hover:text-gray-900">
            Add Property
          </Link>
          <Link href="/housing/admin/verification" className="text-sm text-gray-600 hover:text-gray-900">
            Verification
          </Link>
          <Link href="/housing/admin/bookings" className="text-sm text-gray-600 hover:text-gray-900">
            Bookings
          </Link>
          <Link href="/housing/admin/escrow" className="text-sm text-gray-600 hover:text-gray-900">
            Escrow
          </Link>
          <Link href="/housing/admin/leads" className="text-sm text-gray-600 hover:text-gray-900">
            Leads
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/housing" className="text-sm text-housing-600 hover:text-housing-700">
            ← Public site
          </Link>
          <LogoutButton />
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}

function LogoutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await clearAdminSessionCookie();
      }}
    >
      <button type="submit" className="text-sm text-gray-500 hover:text-gray-700 transition-colors">
        Sign out
      </button>
    </form>
  );
}
