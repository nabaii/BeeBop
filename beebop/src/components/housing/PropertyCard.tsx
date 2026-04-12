"use client";

import Link from "next/link";
import type { HousingProperty } from "@/types/housing";
import TrustBadge from "./TrustBadge";

function formatPrice(property: Pick<HousingProperty, "price" | "price_period">): string {
  const p = property.price.toLocaleString("en-NG");
  switch (property.price_period) {
    case "per_night": return `₦${p}/night`;
    case "per_year":  return `₦${p}/year`;
    case "total":     return `₦${p}`;
  }
}

interface PropertyCardProps {
  property: HousingProperty;
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const typeLabel = {
    shortlet: "Short-let",
    sale: "For Sale",
    rent: "For Rent",
    student: "Student",
  }[property.listing_type];

  const typeColor = {
    shortlet: "bg-housing-100 text-housing-700",
    sale: "bg-amber-100 text-amber-700",
    rent: "bg-emerald-100 text-emerald-700",
    student: "bg-indigo-100 text-indigo-700",
  }[property.listing_type];

  return (
    <Link
      href={`/housing/property/${property.id}`}
      className="group block bg-white border border-ivory-dark rounded-xl overflow-hidden hover:border-housing-300 hover:shadow-md transition-all"
    >
      {/* Thumbnail */}
      <div className="h-40 bg-gradient-to-br from-housing-100 to-housing-200 relative flex items-center justify-center">
        {property.thumbnail_url ? (
          <img
            src={property.thumbnail_url}
            alt={property.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-sm text-gray-400 uppercase tracking-wide">No photo</span>
        )}
        {/* Type badge */}
        <span className={`absolute top-3 left-3 text-xs font-semibold px-2 py-1 rounded-full ${typeColor}`}>
          {typeLabel}
        </span>
        {/* Trust tier badge */}
        <span className="absolute top-3 right-3">
          <TrustBadge
            tier={property.trust_tier}
            verificationStatus={property.verification_status}
          />
        </span>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-charcoal text-sm leading-tight mb-1 group-hover:text-housing-700 transition-colors line-clamp-2">
          {property.title}
        </h3>
        <p className="text-xs text-gray-500 mb-3 flex items-center gap-1">
          <LocationIcon />
          {property.area}, {property.city}
        </p>

        {/* Stats row */}
        {property.bedrooms > 0 && (
          <div className="flex gap-3 text-xs text-gray-600 mb-3">
            <span className="flex items-center gap-1">
              <BedIcon /> {property.bedrooms} bed{property.bedrooms !== 1 ? "s" : ""}
            </span>
            <span className="flex items-center gap-1">
              <BathIcon /> {property.bathrooms} bath{property.bathrooms !== 1 ? "s" : ""}
            </span>
            {property.building_size_sqm && (
              <span>{property.building_size_sqm}sqm</span>
            )}
            {property.plot_size_sqm && !property.building_size_sqm && (
              <span>{property.plot_size_sqm}sqm plot</span>
            )}
          </div>
        )}

        {/* Price + CTA */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-charcoal">
            {formatPrice(property)}
          </span>
          <span className="text-xs text-housing-600 font-medium group-hover:text-housing-700">
            Chat with property →
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Compact inline card — used inside chat messages */
export function PropertyCardInline({ property }: { property: HousingProperty }) {
  const typeColor = {
    shortlet: "border-housing-200 bg-housing-50",
    sale: "border-amber-200 bg-amber-50",
    rent: "border-emerald-200 bg-emerald-50",
    student: "border-indigo-200 bg-indigo-50",
  }[property.listing_type];

  return (
    <Link
      href={`/housing/property/${property.id}`}
      className={`flex items-center gap-3 p-3 rounded-xl border ${typeColor} hover:shadow-sm transition-all group`}
    >
      <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center text-xl flex-shrink-0 border border-ivory-dark">
        {property.listing_type === "shortlet" ? "S" : property.bedrooms === 0 ? "L" : "H"}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-charcoal truncate">{property.title}</p>
        <p className="text-xs text-gray-500">{property.area} · {formatPrice(property)}</p>
        {property.bedrooms > 0 && (
          <p className="text-xs text-gray-400">{property.bedrooms} bed · {property.bathrooms} bath</p>
        )}
      </div>
      <span className="text-xs text-housing-600 font-medium group-hover:text-housing-700 flex-shrink-0">
        View →
      </span>
    </Link>
  );
}

function LocationIcon() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function BedIcon() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12h18M3 6h18M3 18h18" />
    </svg>
  );
}

function BathIcon() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12h16M4 12V7a3 3 0 016 0v5M4 12v5a2 2 0 002 2h12a2 2 0 002-2v-5" />
    </svg>
  );
}
