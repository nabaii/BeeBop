"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import HousingMessageBubble, { HousingTypingIndicator } from "@/components/housing/HousingMessageBubble";
import HousingChatInput from "@/components/housing/HousingChatInput";
import type { HousingChatMessage, HousingProperty } from "@/types/housing";

const SUGGESTIONS = [
  "I need a 3-bed shortlet in Maitama for next weekend",
  "Show me 2-bedroom apartments in Jahi under ₦80k/night",
  "Looking for land in Katampe Extension with C of O",
  "4-bedroom house for sale in Abuja, budget ₦200M",
  "Affordable shortlet in Wuse 2 for 3 nights",
  "2-bedroom apartment for rent in Gwarinpa",
];

export default function HousingSearchPage() {
  const [messages, setMessages] = useState<HousingChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = useCallback(async (text: string) => {
    const userMsg: HousingChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/housing/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
        }),
      });

      if (!res.ok) throw new Error("Search request failed");

      const data = await res.json();
      const properties: HousingProperty[] | null = data.properties ?? null;

      const assistantMsg: HousingChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
        search_results: properties,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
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
      setIsLoading(false);
    }
  }, [messages]);

  function handleSubmit() {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue("");
    sendMessage(text);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 ? (
            <WelcomeScreen onSuggestion={(s) => {
              setInputValue("");
              sendMessage(s);
            }} />
          ) : (
            <>
              {messages.map((msg) => (
                <HousingMessageBubble key={msg.id} message={msg} />
              ))}
              {isLoading && <HousingTypingIndicator />}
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
        isLoading={isLoading}
      />
    </div>
  );
}

function WelcomeScreen({ onSuggestion }: { onSuggestion: (s: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <h2 className="text-2xl font-bold text-charcoal mb-2">
        Find your perfect property
      </h2>
      <p className="text-gray-500 text-sm max-w-sm mb-8">
        Describe what you&apos;re looking for in plain language. BeeBop searches
        only verified Abuja properties.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-2xl">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSuggestion(s)}
            className="text-left px-4 py-3 rounded-xl border border-ivory-dark bg-white hover:border-housing-300 hover:bg-housing-50 text-sm text-charcoal transition-colors"
          >
            &ldquo;{s}&rdquo;
          </button>
        ))}
      </div>
    </div>
  );
}
