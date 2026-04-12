import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "BeeBop Housing — Every Property Has a Voice",
  description:
    "Discover, evaluate, and book Nigerian properties through conversational AI. Verified shortlets, sales, and rentals in Abuja.",
};

export default function HousingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      {/* Top Nav */}
      <header className="border-b border-ivory-dark bg-ivory/95 backdrop-blur-sm sticky top-0 z-30 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/housing" className="flex items-center gap-2 font-bold text-charcoal hover:text-housing-700 transition-colors">
            <span className="tracking-tight">BeeBop</span>
            <span className="text-housing-500 font-medium">Housing</span>
          </Link>

          {/* Nav links */}
          <nav className="hidden sm:flex items-center gap-1">
            <NavLink href="/housing/search">Search</NavLink>
            <NavLink href="/housing?type=shortlet">Short-lets</NavLink>
            <NavLink href="/housing?type=sale">Buy</NavLink>
            <NavLink href="/housing?type=rent">Rent</NavLink>
            <NavLink href="/housing/student">Student</NavLink>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
            >
              BeeBop Foods
            </Link>
            <Link
              href="/housing/owner"
              className="text-xs text-housing-600 hover:text-housing-700 font-medium transition-colors px-2 py-1"
            >
              List a property
            </Link>
            <Link
              href="/housing/admin"
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors px-2 py-1"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="px-3 py-1.5 text-sm text-gray-600 hover:text-housing-700 hover:bg-housing-50 rounded-lg transition-colors"
    >
      {children}
    </Link>
  );
}
