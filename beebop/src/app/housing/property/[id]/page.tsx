"use client";

import { useState, useCallback, useRef, useEffect, use } from "react";
import Link from "next/link";
import HousingMessageBubble, { HousingTypingIndicator } from "@/components/housing/HousingMessageBubble";
import HousingChatInput from "@/components/housing/HousingChatInput";
import BookingPaymentPrompt from "@/components/housing/BookingPaymentPrompt";
import TrustBadge from "@/components/housing/TrustBadge";
import type { HousingChatMessage, HousingProperty } from "@/types/housing";

function formatPrice(property: Pick<HousingProperty, "price" | "price_period">): string {
  const p = property.price.toLocaleString("en-NG");
  switch (property.price_period) {
    case "per_night": return `₦${p}/night`;
    case "per_year":  return `₦${p}/year`;
    case "total":     return `₦${p}`;
  }
}

interface PendingPayment {
  paymentUrl: string;
  totalAmount: number;
  bookingReference: string;
  checkIn: string;
  checkOut: string;
}

const PROPERTY_SUGGESTIONS: Record<string, string[]> = {
  shortlet: [
    "Is the generator available 24 hours?",
    "How far is it from the airport?",
    "Can I check in at 10pm?",
    "Is there fast WiFi?",
    "I want to book this weekend",
  ],
  sale: [
    "What's the title document?",
    "How's the access road during rainy season?",
    "What's included in the sale price?",
    "Can I schedule a site visit?",
    "What's the water supply like?",
  ],
  rent: [
    "How many years upfront is required?",
    "What's the power supply like?",
    "Are pets allowed?",
    "Can I schedule a viewing?",
    "What utilities are included?",
  ],
};

export default function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [property, setProperty] = useState<HousingProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<HousingChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load property data
  useEffect(() => {
    fetch(`/api/housing/properties/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setProperty(data.property ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const sendMessage = useCallback(async (text: string) => {
    const userMsg: HousingChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    try {
      const res = await fetch("/api/housing/property-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          property_id: id,
        }),
      });

      if (!res.ok) throw new Error("Chat request failed");
      const data = await res.json();

      const assistantMsg: HousingChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (data.payment_url && data.booking_reference) {
        const checkInMatch = data.reply.match(/(\d{4}-\d{2}-\d{2})/g);
        setPendingPayment({
          paymentUrl: data.payment_url,
          totalAmount: data.booking_total ?? 0,
          bookingReference: data.booking_reference,
          checkIn: checkInMatch?.[0] ?? "",
          checkOut: checkInMatch?.[1] ?? "",
        });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  }, [id, messages]);

  function handleSubmit() {
    const text = inputValue.trim();
    if (!text || isThinking) return;
    setInputValue("");
    sendMessage(text);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-3.5rem)]">
        <div className="text-center text-gray-400">
          <p className="text-sm animate-pulse">Loading property…</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-3.5rem)] text-center px-4">
        <h2 className="text-lg font-semibold text-charcoal mb-2">Property not found</h2>
        <p className="text-sm text-gray-500 mb-6">
          This listing may have been removed or is no longer active.
        </p>
        <Link
          href="/housing/search"
          className="text-sm text-housing-600 hover:text-housing-700 font-medium"
        >
          ← Search all properties
        </Link>
      </div>
    );
  }

  const suggestions = PROPERTY_SUGGESTIONS[property.listing_type] ?? PROPERTY_SUGGESTIONS.shortlet;

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* ── Left: Property info panel ── */}
      <aside className="lg:w-80 xl:w-96 flex-shrink-0 border-b lg:border-b-0 lg:border-r border-ivory-dark overflow-y-auto bg-ivory">
        {/* Photo */}
        <div className="h-48 bg-gradient-to-br from-housing-100 to-housing-200 flex items-center justify-center relative">
          {property.thumbnail_url ? (
            <img src={property.thumbnail_url} alt={property.title} className="w-full h-full object-cover" />
          ) : (
            <span className="text-sm text-gray-400 uppercase tracking-wide">No photo</span>
          )}
          {/* Badges */}
          <div className="absolute top-3 left-3 flex gap-2">
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
              property.listing_type === "shortlet" ? "bg-housing-100 text-housing-700" :
              property.listing_type === "sale" ? "bg-amber-100 text-amber-700" :
              "bg-emerald-100 text-emerald-700"
            }`}>
              {property.listing_type === "shortlet" ? "Short-let" : property.listing_type === "sale" ? "For Sale" : "For Rent"}
            </span>
          </div>
          <div className="absolute top-3 right-3">
            <TrustBadge
              tier={property.trust_tier}
              verificationStatus={property.verification_status}
            />
          </div>
        </div>

        {/* Details */}
        <div className="p-5">
          <h1 className="font-bold text-charcoal text-base leading-tight mb-1">{property.title}</h1>
          <p className="text-sm text-gray-500 mb-3">
            {property.address}
          </p>

          {/* Price */}
          <div className="text-xl font-bold text-charcoal mb-4">
            {formatPrice(property)}
          </div>

          {/* Trust tier panel */}
          {property.trust_public_note && (
            <div className="mb-4 bg-white border border-housing-200 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrustBadge
                  tier={property.trust_tier}
                  verificationStatus={property.verification_status}
                />
                <span className="text-xs font-semibold text-gray-700">Trust</span>
              </div>
              <p className="text-xs text-gray-600">{property.trust_public_note}</p>
              {property.escrow_enabled && (
                <p className="text-[11px] text-housing-700 mt-1">
                  Payments held in BeeBop escrow.
                </p>
              )}
            </div>
          )}

          {/* Stats */}
          {property.bedrooms > 0 && (
            <div className="flex gap-4 text-sm text-gray-600 mb-4">
              <div className="text-center">
                <div className="text-lg font-bold text-charcoal">{property.bedrooms}</div>
                <div className="text-xs text-gray-400">Bedrooms</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-charcoal">{property.bathrooms}</div>
                <div className="text-xs text-gray-400">Bathrooms</div>
              </div>
              {property.building_size_sqm && (
                <div className="text-center">
                  <div className="text-lg font-bold text-charcoal">{property.building_size_sqm}</div>
                  <div className="text-xs text-gray-400">sqm</div>
                </div>
              )}
            </div>
          )}

          {/* Amenities */}
          {property.amenities && property.amenities.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Amenities</p>
              <div className="flex flex-wrap gap-1.5">
                {property.amenities.map((a) => (
                  <span key={a} className="text-xs bg-housing-50 text-housing-700 px-2 py-1 rounded-full border border-housing-100">
                    {formatAmenity(a)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {property.description && (
            <p className="text-xs text-gray-500 leading-relaxed">{property.description}</p>
          )}

          {/* Back link */}
          <Link
            href="/housing/search"
            className="mt-5 flex items-center gap-1 text-xs text-housing-600 hover:text-housing-700 font-medium"
          >
            ← All properties
          </Link>
        </div>
      </aside>

      {/* ── Right: Chat panel ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Chat header */}
        <div className="px-5 py-3 border-b border-ivory-dark bg-ivory flex-shrink-0 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-charcoal">Chat with this property</p>
            <p className="text-xs text-gray-400">{property.area}, {property.city}</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-housing-600 bg-housing-50 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-housing-500 rounded-full animate-pulse" />
            AI-powered
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          <div className="max-w-2xl mx-auto">
            {messages.length === 0 ? (
              <PropertyWelcome
                listingType={property.listing_type}
                suggestions={suggestions}
                onSuggestion={(s) => sendMessage(s)}
              />
            ) : (
              <>
                {messages.map((msg) => (
                  <HousingMessageBubble key={msg.id} message={msg} />
                ))}
                {pendingPayment && !isThinking && (
                  <BookingPaymentPrompt
                    paymentUrl={pendingPayment.paymentUrl}
                    totalAmount={pendingPayment.totalAmount}
                    bookingReference={pendingPayment.bookingReference}
                    checkIn={pendingPayment.checkIn}
                    checkOut={pendingPayment.checkOut}
                  />
                )}
                {isThinking && <HousingTypingIndicator />}
              </>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input */}
        <HousingChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
          isLoading={isThinking}
          placeholder={
            property.listing_type === "shortlet"
              ? "Ask about availability, amenities, or book…"
              : "Ask about specs, documents, or schedule a visit…"
          }
        />
      </div>
    </div>
  );
}

function PropertyWelcome({
  listingType,
  suggestions,
  onSuggestion,
}: {
  listingType: string;
  suggestions: string[];
  onSuggestion: (s: string) => void;
}) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-4">
      <h3 className="font-semibold text-charcoal mb-1 text-base">
        Ask anything about this property
      </h3>
      <p className="text-sm text-gray-500 max-w-sm mb-6">
        {listingType === "shortlet"
          ? "Check availability, ask about amenities, or book your stay."
          : "Ask about the specs, title documents, or request a site visit."}
      </p>
      <div className="grid grid-cols-1 gap-2 w-full max-w-lg">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => onSuggestion(s)}
            className="text-left px-4 py-2.5 rounded-xl border border-ivory-dark bg-white hover:border-housing-300 hover:bg-housing-50 text-sm text-charcoal transition-colors"
          >
            &ldquo;{s}&rdquo;
          </button>
        ))}
      </div>
    </div>
  );
}

function formatAmenity(a: string): string {
  return a.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
