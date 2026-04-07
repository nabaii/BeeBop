import Link from "next/link";

export const metadata = { title: "BeeBop Admin" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top nav */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-bold text-brand-600 text-xl">B</span>
          <span className="font-semibold text-gray-900">BeeBop Admin</span>
          <span className="text-gray-300">|</span>
          <Link href="/admin" className="text-sm text-gray-600 hover:text-gray-900">
            Orders
          </Link>
        </div>
        <LogoutButton />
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
        const { cookies } = await import("next/headers");
        const store = await cookies();
        store.delete("admin_token");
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
