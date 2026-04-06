"use client";

import { useEffect, useRef, useState } from "react";
import MessageBubble, { TypingIndicator } from "./MessageBubble";
import ChatInput from "./ChatInput";
import PaymentPrompt from "./PaymentPrompt";
import type { Cart, ChatMessage } from "@/types";

interface PendingPayment {
  paymentUrl: string;
  totalAmount: number;
  orderReference: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  cart: Cart;
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  pendingPayment?: PendingPayment | null;
}

export default function ChatPanel({
  messages,
  cart,
  isLoading,
  onSendMessage,
  pendingPayment,
}: ChatPanelProps) {
  const [inputValue, setInputValue] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  function handleSubmit() {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue("");
    onSendMessage(text);
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-gray-200 bg-white flex-shrink-0">
        <div>
          <h1 className="font-semibold text-gray-900 text-sm">BeeBop Market</h1>
          <p className="text-xs text-gray-500">Bulk food — farm to your kitchen</p>
        </div>
        {cart.item_count > 0 && <CartBadge cart={cart} />}
      </header>

      {/* Message history */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 ? (
            <WelcomeScreen onSuggestion={onSendMessage} />
          ) : (
            <>
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
              {pendingPayment && !isLoading && (
                <PaymentPrompt
                  paymentUrl={pendingPayment.paymentUrl}
                  totalAmount={pendingPayment.totalAmount}
                  orderReference={pendingPayment.orderReference}
                />
              )}
              {isLoading && <TypingIndicator />}
            </>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSubmit={handleSubmit}
        isLoading={isLoading}
      />
    </div>
  );
}

function WelcomeScreen({ onSuggestion }: { onSuggestion: (text: string) => void }) {
  const suggestions = [
    "I need 50kg of tomatoes by Friday",
    "What grains do you have in stock?",
    "I want to order chicken and onions for next week",
    "Show me bulk pricing for rice",
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="text-5xl mb-4">🐝</div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">
        Welcome to BeeBop
      </h2>
      <p className="text-gray-500 text-sm max-w-sm mb-8">
        Order bulk food commodities directly from Nigerian farms. Just tell me
        what you need and I&apos;ll sort it out.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
        {suggestions.map((s) => (
          <SuggestionChip key={s} text={s} onClick={onSuggestion} />
        ))}
      </div>
    </div>
  );
}

function SuggestionChip({ text, onClick }: { text: string; onClick: (text: string) => void }) {
  return (
    <button
      onClick={() => onClick(text)}
      className="text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-brand-400 hover:bg-brand-50 text-sm text-gray-700 transition-colors"
    >
      &ldquo;{text}&rdquo;
    </button>
  );
}

function CartBadge({ cart }: { cart: Cart }) {
  return (
    <div className="flex items-center gap-2 bg-brand-50 border border-brand-200 rounded-lg px-3 py-1.5">
      <span className="text-sm">🛒</span>
      <div className="text-xs">
        <span className="font-semibold text-brand-800">
          {cart.item_count} item{cart.item_count !== 1 ? "s" : ""}
        </span>
        <span className="text-brand-600 ml-1">
          · ₦{cart.total.toLocaleString("en-NG")}
        </span>
      </div>
    </div>
  );
}
