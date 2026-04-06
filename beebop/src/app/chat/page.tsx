"use client";

import { useState, useCallback } from "react";
import Sidebar from "@/components/chat/Sidebar";
import ChatPanel from "@/components/chat/ChatPanel";
import type { Cart, ChatMessage, Conversation } from "@/types";

interface PendingPayment {
  paymentUrl: string;
  totalAmount: number;
  orderReference: string;
}

const EMPTY_CART: Cart = { items: [], total: 0, item_count: 0 };

export default function ChatPage() {
  const [conversations, setConversations] = useState<
    Pick<Conversation, "id" | "title" | "updated_at">[]
  >([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null);

  function startNewConversation() {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    setConversations((prev) => [{ id, title: null, updated_at: now }, ...prev]);
    setActiveId(id);
    setMessages([]);
    setCart(EMPTY_CART);
    setPendingPayment(null);
  }

  function selectConversation(id: string) {
    setActiveId(id);
    setMessages([]);
    setCart(EMPTY_CART);
    setPendingPayment(null);
  }

  const sendMessage = useCallback(
    async (text: string) => {
      // Ensure there is an active conversation
      let conversationId = activeId;
      if (!conversationId) {
        conversationId = crypto.randomUUID();
        const now = new Date().toISOString();
        setConversations((prev) => [
          { id: conversationId!, title: text.slice(0, 40), updated_at: now },
          ...prev,
        ]);
        setActiveId(conversationId);
      }

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId,
            message: text,
            messages: [...messages, userMsg],
            cart,
          }),
        });

        if (!res.ok) throw new Error("Chat request failed");

        const data = await res.json();

        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.reply,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
        if (data.cart) setCart(data.cart);
        if (data.payment_url) {
          // Extract order reference from the reply or fall back to a generic label
          const refMatch = (data.reply as string).match(/BBP-[A-Z0-9]+/);
          setPendingPayment({
            paymentUrl: data.payment_url,
            totalAmount: data.cart?.total ?? cart.total,
            orderReference: refMatch ? refMatch[0] : "your order",
          });
        }

        // Update conversation title on first exchange
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? { ...c, updated_at: new Date().toISOString(), title: c.title ?? text.slice(0, 40) }
              : c
          )
        );
      } catch {
        const errMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [activeId, messages, cart]
  );

  return (
    <>
      <Sidebar
        conversations={conversations}
        activeConversationId={activeId}
        onSelectConversation={selectConversation}
        onNewConversation={startNewConversation}
      />
      <ChatPanel
        messages={messages}
        cart={cart}
        isLoading={isLoading}
        onSendMessage={sendMessage}
        pendingPayment={pendingPayment}
      />
    </>
  );
}
