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
        className="md:hidden fixed top-3 left-3 z-20 p-2 rounded-lg bg-white border border-gray-200 shadow-sm"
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
          bg-gray-50 border-r border-gray-200
          transition-transform duration-200 ease-in-out
        `}
      >
        {/* Logo */}
        <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
          <span className="text-brand-500 text-2xl">🐝</span>
          <span className="font-semibold text-gray-900 text-lg tracking-tight">
            BeeBop
          </span>
        </div>

        {/* New Chat button */}
        <div className="px-3 py-3">
          <button
            onClick={onNewConversation}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg
              bg-brand-500 hover:bg-brand-600 text-white font-medium text-sm
              transition-colors"
          >
            <PlusIcon />
            New order chat
          </button>
        </div>

        {/* Conversation list */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
          {conversations.length === 0 ? (
            <p className="text-xs text-gray-400 text-center mt-6 px-2">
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
                      ? "bg-brand-100 text-brand-900 font-medium"
                      : "text-gray-700 hover:bg-gray-100"
                  }
                `}
              >
                <span className="block truncate">
                  {conv.title ?? "New conversation"}
                </span>
                <span className="block text-xs text-gray-400 mt-0.5">
                  {formatDate(conv.updated_at)}
                </span>
              </button>
            ))
          )}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200">
          <p className="text-xs text-gray-400">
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
