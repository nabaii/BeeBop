import Link from "next/link";
import { searchProperties } from "@/lib/housing/properties";
import PropertyCard from "@/components/housing/PropertyCard";

export default async function HousingHomePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;

  // Load a sample of active properties
  const properties = await searchProperties("", {
    listing_type: type as "shortlet" | "sale" | "rent" | undefined,
    maxResults: 6,
  });

  return (
    <div>
      {/* Hero banner */}
      <section className="bg-gradient-to-br from-housing-600 to-housing-800 text-white py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4 leading-tight">
            Every property has a voice.
          </h1>
          <p className="text-housing-200 text-lg mb-8 max-w-xl mx-auto">
            Describe what you need in plain language — BeeBop finds, qualifies,
            and lets you talk directly to verified Abuja properties.
          </p>
          <Link
            href="/housing/search"
            className="inline-flex items-center gap-2 bg-white text-housing-700 font-semibold px-8 py-3.5 rounded-xl hover:bg-housing-50 transition-colors text-base shadow-lg"
          >
            <SearchIcon />
            Find a property
          </Link>
        </div>
      </section>

      {/* Filter tabs */}
      <section className="border-b border-gray-200 bg-white sticky top-14 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 py-2">
          {[
            { label: "All", value: "" },
            { label: "Short-lets", value: "shortlet" },
            { label: "For Sale", value: "sale" },
            { label: "For Rent", value: "rent" },
          ].map((tab) => (
            <Link
              key={tab.value}
              href={tab.value ? `/housing?type=${tab.value}` : "/housing"}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                (type ?? "") === tab.value
                  ? "bg-housing-500 text-white font-medium"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Property grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {properties.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-sm">No properties listed yet. Check back soon.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                {type ? { shortlet: "Short-lets", sale: "Properties for Sale", rent: "Rentals" }[type] : "Featured Properties"}
                <span className="ml-2 text-sm font-normal text-gray-400">
                  — BeeBop verified
                </span>
              </h2>
              <Link
                href="/housing/search"
                className="text-sm text-housing-600 hover:text-housing-700 font-medium"
              >
                Search with AI →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {properties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* How it works */}
      <section className="border-t border-gray-100 bg-gray-50 py-14 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl font-bold text-gray-900 text-center mb-10">
            How BeeBop Housing works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                icon: "1",
                title: "Describe what you need",
                desc: "Type your requirements in plain language. BeeBop's AI understands budget, area, size, and features.",
              },
              {
                icon: "2",
                title: "Chat with the property",
                desc: "Ask any question — generator, water, room dimensions, commute times. Get instant, accurate answers.",
              },
              {
                icon: "3",
                title: "Book or buy securely",
                desc: "Shortlets use Paystack escrow. Sales use our partner law firm for document custody.",
              },
            ].map((step) => (
              <div key={step.title} className="text-center">
                <div className="text-4xl mb-3">{step.icon}</div>
                <h3 className="font-semibold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}
