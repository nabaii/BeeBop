"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import UnifiedSidebar, { SidebarToggle, type ProductMode } from "@/components/UnifiedSidebar";
import { PropertyCardInline } from "@/components/housing/PropertyCard";
import PaymentPrompt from "@/components/chat/PaymentPrompt";
import BookingPaymentPrompt from "@/components/housing/BookingPaymentPrompt";
import type { Cart } from "@/types";
import type { HousingProperty } from "@/types/housing";

interface UnifiedMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  search_results?: HousingProperty[];
}

interface ConversationEntry {
  id: string;
  title: string | null;
  mode: ProductMode;
  updated_at: string;
  messages: UnifiedMessage[];
  cart: Cart;
}

interface PendingPayment {
  type: "foods" | "housing";
  paymentUrl: string;
  totalAmount: number;
  reference: string;
  checkIn?: string;
  checkOut?: string;
}

const EMPTY_CART: Cart = { items: [], total: 0, item_count: 0 };

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mode, setMode] = useState<ProductMode>("housing");
  const [conversations, setConversations] = useState<ConversationEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UnifiedMessage[]>([]);
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasMessages = messages.length > 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [inputValue]);

  function handleModeChange(newMode: ProductMode) {
    if (newMode === mode) return;
    setMode(newMode);
    setActiveId(null);
    setMessages([]);
    setCart(EMPTY_CART);
    setPendingPayment(null);
  }

  function startNewChat() {
    setActiveId(null);
    setMessages([]);
    setCart(EMPTY_CART);
    setPendingPayment(null);
  }

  function selectConversation(id: string) {
    const conv = conversations.find((c) => c.id === id);
    if (!conv) return;
    setActiveId(id);
    setMessages(conv.messages);
    setCart(conv.cart);
    setMode(conv.mode);
    setPendingPayment(null);
  }

  const sendMessage = useCallback(
    async (text: string) => {
      let conversationId = activeId;

      if (!conversationId) {
        conversationId = crypto.randomUUID();
        const now = new Date().toISOString();
        const newConv: ConversationEntry = {
          id: conversationId,
          title: text.slice(0, 40),
          mode,
          updated_at: now,
          messages: [],
          cart: EMPTY_CART,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(conversationId);
      }

      const userMsg: UnifiedMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        created_at: new Date().toISOString(),
      };

      const updatedMessages = [...messages, userMsg];
      setMessages(updatedMessages);
      setIsLoading(true);

      try {
        let assistantMsg: UnifiedMessage;

        if (mode === "foods") {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              conversationId,
              message: text,
              messages: updatedMessages,
              cart,
            }),
          });
          if (!res.ok) throw new Error("Chat request failed");
          const data = await res.json();

          assistantMsg = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.reply,
            created_at: new Date().toISOString(),
          };

          if (data.cart) setCart(data.cart);
          if (data.payment_url) {
            const refMatch = (data.reply as string).match(/BBP-[A-Z0-9]+/);
            setPendingPayment({
              type: "foods",
              paymentUrl: data.payment_url,
              totalAmount: data.cart?.total ?? cart.total,
              reference: refMatch ? refMatch[0] : "your order",
            });
          }
        } else {
          const res = await fetch("/api/housing/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: updatedMessages }),
          });
          if (!res.ok) throw new Error("Search request failed");
          const data = await res.json();

          assistantMsg = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.reply,
            search_results: data.properties ?? undefined,
            created_at: new Date().toISOString(),
          };
        }

        const finalMessages = [...updatedMessages, assistantMsg];
        setMessages(finalMessages);

        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updated_at: new Date().toISOString(),
                  title: c.title ?? text.slice(0, 40),
                  messages: finalMessages,
                  cart: mode === "foods" ? cart : EMPTY_CART,
                }
              : c
          )
        );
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
    },
    [activeId, messages, cart, mode]
  );

  function handleSubmit() {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue("");
    sendMessage(text);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  const modeLabel = mode === "foods" ? "Foods" : "Housing";

  // ── The input box (shared between welcome + chat states) ───────────────────

  const inputBox = (
    <div className={`w-full ${hasMessages ? "max-w-3xl mx-auto" : "max-w-2xl"}`}>
      <div className="relative">
        <textarea
          ref={textareaRef}
          rows={1}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            mode === "foods"
              ? "What do you need today?"
              : "Describe what you're looking for..."
          }
          disabled={isLoading}
          className={`
            w-full resize-none rounded-2xl border border-gray-200
            pl-5 pr-14 py-4 text-sm text-charcoal placeholder-gray-400
            bg-white shadow-sm
            focus:outline-none focus:ring-2 focus:border-transparent
            disabled:opacity-50 disabled:cursor-not-allowed
            min-h-[52px] max-h-[220px] overflow-hidden leading-relaxed
            ${mode === "foods" ? "focus:ring-brand-400" : "focus:ring-housing-400"}
          `}
        />
        <button
          onClick={handleSubmit}
          disabled={!inputValue.trim() || isLoading}
          className={`
            absolute right-3 bottom-3
            w-8 h-8 rounded-lg
            disabled:bg-gray-200 disabled:cursor-not-allowed
            flex items-center justify-center transition-colors
            ${
              mode === "foods"
                ? "bg-brand-500 hover:bg-brand-600"
                : "bg-housing-500 hover:bg-housing-600"
            }
          `}
          aria-label="Send message"
        >
          {isLoading ? <SpinnerIcon /> : <SendIcon />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex overflow-hidden bg-ivory">
      <UnifiedSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        mode={mode}
        onModeChange={handleModeChange}
        conversations={conversations.map((c) => ({
          id: c.id,
          title: c.title,
          mode: c.mode,
          updated_at: c.updated_at,
        }))}
        activeConversationId={activeId}
        onSelectConversation={selectConversation}
        onNewChat={startNewChat}
      />

      <div className="flex-1 flex flex-col overflow-hidden relative transition-all duration-200">
        {/* Sidebar toggle — always top-left, dynamic position */}
        {!sidebarOpen && (
          <div className="absolute top-3 left-3 z-20 lg:hidden">
            <SidebarToggle onClick={() => setSidebarOpen(true)} />
          </div>
        )}

        {!hasMessages ? (
          /* ════════════════════════════════════════════════════════════════════
             WELCOME STATE — centered greeting + input (like Claude)
             ════════════════════════════════════════════════════════════════════ */
          <div className="flex-1 flex flex-col items-center justify-center px-6">
            <h1 className="text-3xl font-semibold text-charcoal mb-10">
              BeeBop {modeLabel}
            </h1>

            {inputBox}

            {mode === "foods" && cart.item_count > 0 && (
              <div className="mt-4 flex items-center gap-2 bg-brand-50 border border-brand-200 rounded-lg px-3 py-1.5">
                <div className="text-xs">
                  <span className="font-semibold text-brand-800">
                    {cart.item_count} item{cart.item_count !== 1 ? "s" : ""}
                  </span>
                  <span className="text-brand-600 ml-1">
                    · ₦{cart.total.toLocaleString("en-NG")}
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ════════════════════════════════════════════════════════════════════
             CHAT STATE — messages + input pinned to bottom
             ════════════════════════════════════════════════════════════════════ */
          <>
            {/* Minimal top bar — only in chat state */}
            <header className="flex items-center justify-between px-6 py-2.5 border-b border-gray-100 bg-ivory/80 backdrop-blur-sm flex-shrink-0">
              <div>
                <h1 className="font-medium text-charcoal text-sm">
                  BeeBop {modeLabel}
                </h1>
              </div>
              {mode === "foods" && cart.item_count > 0 && (
                <div className="flex items-center gap-2 bg-brand-50 border border-brand-200 rounded-lg px-3 py-1">
                  <div className="text-xs">
                    <span className="font-semibold text-brand-800">
                      {cart.item_count} item{cart.item_count !== 1 ? "s" : ""}
                    </span>
                    <span className="text-brand-600 ml-1">
                      · ₦{cart.total.toLocaleString("en-NG")}
                    </span>
                  </div>
                </div>
              )}
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="max-w-3xl mx-auto">
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} mode={mode} />
                ))}

                {pendingPayment && !isLoading && pendingPayment.type === "foods" && (
                  <PaymentPrompt
                    paymentUrl={pendingPayment.paymentUrl}
                    totalAmount={pendingPayment.totalAmount}
                    orderReference={pendingPayment.reference}
                  />
                )}
                {pendingPayment && !isLoading && pendingPayment.type === "housing" && (
                  <BookingPaymentPrompt
                    paymentUrl={pendingPayment.paymentUrl}
                    totalAmount={pendingPayment.totalAmount}
                    bookingReference={pendingPayment.reference}
                    checkIn={pendingPayment.checkIn ?? ""}
                    checkOut={pendingPayment.checkOut ?? ""}
                  />
                )}

                {isLoading && <TypingIndicator mode={mode} />}
                <div ref={bottomRef} />
              </div>
            </div>

            {/* Bottom input */}
            <div className="bg-ivory px-4 py-3 flex-shrink-0">
              {inputBox}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({
  message,
  mode,
}: {
  message: UnifiedMessage;
  mode: ProductMode;
}) {
  const isUser = message.role === "user";
  const avatarBg = mode === "foods" ? "bg-brand-500" : "bg-housing-500";
  const userBg = mode === "foods" ? "bg-brand-500" : "bg-housing-500";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      {!isUser && (
        <div
          className={`flex-shrink-0 w-7 h-7 rounded-full ${avatarBg} flex items-center justify-center mr-2 mt-0.5`}
        >
          <span className="text-[10px] font-bold text-white">B</span>
        </div>
      )}

      <div className="max-w-[80%] flex flex-col gap-2">
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? `${userBg} text-white rounded-br-sm`
              : "bg-ivory-dark text-charcoal rounded-bl-sm"
          }`}
        >
          {message.content.split("\n").map((line, i, arr) => (
            <span key={i}>
              {line}
              {i < arr.length - 1 && <br />}
            </span>
          ))}
        </div>

        {!isUser &&
          message.search_results &&
          message.search_results.length > 0 && (
            <div className="flex flex-col gap-2">
              {message.search_results.map((p) => (
                <PropertyCardInline key={p.id} property={p} />
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

// ── Typing Indicator ─────────────────────────────────────────────────────────

function TypingIndicator({ mode }: { mode: ProductMode }) {
  const avatarBg = mode === "foods" ? "bg-brand-500" : "bg-housing-500";

  return (
    <div className="flex justify-start mb-4">
      <div
        className={`flex-shrink-0 w-7 h-7 rounded-full ${avatarBg} flex items-center justify-center mr-2`}
      >
        <span className="text-[10px] font-bold text-white">B</span>
      </div>
      <div className="bg-ivory-dark px-4 py-3 rounded-2xl rounded-bl-sm">
        <div className="flex gap-1 items-center h-4">
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
        </div>
      </div>
    </div>
  );
}

// ── Icons ────────────────────────────────────────────────────────────────────

function SendIcon() {
  return (
    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg className="w-4 h-4 text-white animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
