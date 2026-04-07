"use client";

import Link from "next/link";

export type ProductMode = "foods" | "housing";

interface ConversationEntry {
  id: string;
  title: string | null;
  mode: ProductMode;
  updated_at: string;
}

interface UnifiedSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  mode: ProductMode;
  onModeChange: (mode: ProductMode) => void;
  conversations: ConversationEntry[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
}

export default function UnifiedSidebar({
  isOpen,
  onToggle,
  mode,
  onModeChange,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
}: UnifiedSidebarProps) {
  const isCollapsed = !isOpen;
  const adminHref = mode === "foods" ? "/admin" : "/housing/admin";

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/20"
          onClick={onToggle}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          h-full flex flex-col overflow-hidden
          w-[280px]
          bg-ivory text-charcoal
          border-r border-ivory-border
          transition-[width,transform] duration-200 ease-in-out
          shadow-lg lg:shadow-none
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0 lg:w-[72px]"}
          lg:relative lg:inset-auto lg:z-auto
          flex-shrink-0
        `}
      >
        {/* Header */}
        <div
          className={`px-3 py-4 ${
            isCollapsed
              ? "flex items-center justify-center"
              : "flex items-center justify-between gap-3"
          }`}
        >
          {isCollapsed ? (
            <SidebarRailToggle isCollapsed={isCollapsed} onClick={onToggle} />
          ) : (
            <>
              <div className="min-w-0 flex items-center gap-3">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-100 text-sm font-bold text-brand-700 shadow-sm shadow-brand-200/50">
                  B
                </span>
                <div className="min-w-0">
                  <span className="block truncate font-semibold tracking-tight text-brand-700">
                    BeeBop
                  </span>
                  <span className="block truncate text-[11px] text-gray-400">
                    Conversational marketplace
                  </span>
                </div>
              </div>
              <SidebarRailToggle isCollapsed={isCollapsed} onClick={onToggle} />
            </>
          )}
        </div>

        {/* New Chat button */}
        <div className="px-3 pb-3">
          <button
            onClick={onNewChat}
            title="New chat"
            className={`w-full rounded-xl border border-ivory-border text-sm font-medium transition-colors ${
              isCollapsed
                ? "flex h-10 items-center justify-center bg-white hover:bg-ivory-dark"
                : "flex items-center gap-2 px-3 py-2.5 hover:bg-ivory-dark"
            }`}
          >
            <PlusIcon />
            {!isCollapsed && "New chat"}
          </button>
        </div>

        {/* Mode selector */}
        <div className="px-3 pb-3">
          {!isCollapsed && (
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Marketplace
            </p>
          )}
          <div className="flex flex-col gap-1">
            <ModeButton
              collapsed={isCollapsed}
              active={mode === "foods"}
              variant="foods"
              title="Foods"
              description="Bulk commodities"
              onClick={() => onModeChange("foods")}
              icon={<FoodsIcon />}
            />
            <ModeButton
              collapsed={isCollapsed}
              active={mode === "housing"}
              variant="housing"
              title="Housing"
              description="Properties and shortlets"
              onClick={() => onModeChange("housing")}
              icon={<HousingIcon />}
            />
          </div>
        </div>

        {/* Divider */}
        <div className="mx-3 border-t border-ivory-border" />

        {/* Conversation history */}
        <nav
          className={`flex-1 overflow-y-auto px-3 py-3 ${
            isCollapsed ? "space-y-2" : "space-y-0.5"
          }`}
        >
          {conversations.length === 0 ? (
            isCollapsed ? (
              <div className="flex justify-center pt-3 text-gray-300">
                <InboxIcon />
              </div>
            ) : (
              <p className="mt-6 px-2 text-center text-xs text-gray-400">
                No conversations yet.
                <br />
                Start by typing below.
              </p>
            )
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                title={conv.title ?? "New conversation"}
                className={`
                  w-full rounded-xl transition-colors
                  ${
                    activeConversationId === conv.id
                      ? isCollapsed
                        ? "bg-white text-charcoal shadow-sm ring-1 ring-ivory-border"
                        : "bg-white text-charcoal shadow-sm"
                      : isCollapsed
                        ? "text-gray-400 hover:bg-white hover:text-charcoal"
                        : "text-gray-500 hover:bg-ivory-dark hover:text-charcoal"
                  }
                `}
              >
                {isCollapsed ? (
                  <span className="flex items-center justify-center px-0 py-1.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-semibold ${
                        conv.mode === "foods"
                          ? "bg-brand-100 text-brand-700"
                          : "bg-housing-100 text-housing-700"
                      }`}
                    >
                      {getConversationBadge(conv.title, conv.mode)}
                    </span>
                  </span>
                ) : (
                  <>
                    <span className="flex items-center gap-2 px-3 pt-2.5">
                      <span
                        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg text-[10px] font-semibold ${
                          conv.mode === "foods"
                            ? "bg-brand-100 text-brand-700"
                            : "bg-housing-100 text-housing-700"
                        }`}
                      >
                        {conv.mode === "foods" ? "F" : "H"}
                      </span>
                      <span className="block flex-1 truncate text-left text-sm">
                        {conv.title ?? "New conversation"}
                      </span>
                    </span>
                    <span className="mt-0.5 block pl-11 pb-2.5 text-left text-[10px] text-gray-400">
                      {formatDate(conv.updated_at)}
                    </span>
                  </>
                )}
              </button>
            ))
          )}
        </nav>

        {/* Footer */}
        <div className="mt-auto border-t border-ivory-border px-3 py-3">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-xs font-semibold text-white">
                N
              </span>
              <Link
                href={adminHref}
                title="Admin"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-white hover:text-charcoal"
              >
                <AdminIcon />
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.18em] text-gray-400">
                  Built for Nigeria
                </p>
                <p className="text-xs text-gray-500">Marketplace assistant</p>
              </div>
              <Link
                href={adminHref}
                className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-medium text-gray-500 transition-colors hover:bg-white hover:text-charcoal"
              >
                <AdminIcon />
                Admin
              </Link>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export function SidebarToggle({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-ivory-border bg-white/90 shadow-sm backdrop-blur transition-colors hover:bg-ivory"
      aria-label="Open sidebar"
    >
      <MenuIcon />
    </button>
  );
}

function SidebarRailToggle({
  isCollapsed,
  onClick,
}: {
  isCollapsed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-white hover:text-charcoal"
      aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
    >
      {isCollapsed ? <ExpandSidebarIcon /> : <CollapseSidebarIcon />}
    </button>
  );
}

function ModeButton({
  active,
  collapsed,
  variant,
  title,
  description,
  icon,
  onClick,
}: {
  active: boolean;
  collapsed: boolean;
  variant: ProductMode;
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`rounded-xl text-sm transition-colors ${
        active
          ? variant === "foods"
            ? "bg-brand-100 text-brand-700"
            : "bg-housing-100 text-housing-700"
          : "text-gray-500 hover:bg-gray-200 hover:text-charcoal"
      } ${
        collapsed
          ? "flex h-10 items-center justify-center"
          : "flex items-center gap-3 px-3 py-2.5 text-left"
      }`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/70">
        {icon}
      </span>
      {!collapsed && (
        <div className="min-w-0">
          <span className="block truncate">{title}</span>
          <span className="block truncate text-[10px] opacity-60">{description}</span>
        </div>
      )}
    </button>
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

function getConversationBadge(title: string | null, mode: ProductMode) {
  const letter = title?.trim().charAt(0).toUpperCase();
  if (letter && /[A-Z0-9]/.test(letter)) return letter;
  return mode === "foods" ? "F" : "H";
}

function PlusIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );
}

function CollapseSidebarIcon() {
  return (
    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
    </svg>
  );
}

function ExpandSidebarIcon() {
  return (
    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg className="w-5 h-5 text-charcoal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function FoodsIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M7 4v5m5-5v5m5-5v5M5 9h14l-1 10a2 2 0 01-2 2H8a2 2 0 01-2-2L5 9z"
      />
    </svg>
  );
}

function HousingIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3 11.5L12 4l9 7.5M6.5 10.5V20h11v-9.5M10 20v-5h4v5"
      />
    </svg>
  );
}

function InboxIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 8a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2h-4l-2-2-2 2H6a2 2 0 01-2-2V8z"
      />
    </svg>
  );
}

function AdminIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.5 12l1.5 1.5 3.5-3.5" />
    </svg>
  );
}
