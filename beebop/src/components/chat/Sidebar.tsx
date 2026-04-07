"use client";

import { useState } from "react";
import type { Conversation } from "@/types";

interface SidebarProps {
  conversations: Pick<Conversation, "id" | "title" | "updated_at">[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
}

export default function Sidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
}: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="md:hidden fixed top-3 left-3 z-20 p-2 rounded-lg bg-ivory border border-ivory-dark shadow-sm"
        aria-label="Toggle sidebar"
      >
        <MenuIcon />
      </button>

      {/* Backdrop (mobile) */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-10 bg-black/20"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
          fixed md:relative z-20 md:z-auto
          w-72 h-full flex flex-col
          bg-charcoal text-white
          transition-transform duration-200 ease-in-out
        `}
      >
        {/* Logo */}
        <div className="px-5 py-4 border-b border-charcoal-light flex items-center gap-2">
          <span className="font-semibold text-brand-500 text-lg tracking-tight">
            BeeBop
          </span>
        </div>

        {/* New Chat button */}
        <div className="px-3 py-3">
          <button
            onClick={onNewConversation}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg
              border border-charcoal-light hover:bg-charcoal-light
              font-medium text-sm transition-colors"
          >
            <PlusIcon />
            New order chat
          </button>
        </div>

        {/* Conversation list */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
          {conversations.length === 0 ? (
            <p className="text-xs text-gray-600 text-center mt-6 px-2">
              No chats yet. Start a new one above.
            </p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`
                  w-full text-left px-3 py-2.5 rounded-lg text-sm
                  transition-colors truncate
                  ${
                    activeConversationId === conv.id
                      ? "bg-charcoal-light text-white font-medium"
                      : "text-gray-400 hover:bg-charcoal-light hover:text-gray-200"
                  }
                `}
              >
                <span className="block truncate">
                  {conv.title ?? "New conversation"}
                </span>
                <span className="block text-xs text-gray-600 mt-0.5">
                  {formatDate(conv.updated_at)}
                </span>
              </button>
            ))
          )}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-charcoal-light">
          <p className="text-xs text-gray-600">
            Bulk food marketplace · Nigeria
          </p>
        </div>
      </aside>
    </>
  );
}

function formatDate(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours < 24) return date.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  if (diffHours < 48) return "Yesterday";
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

function PlusIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}
