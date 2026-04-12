import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getConversationMessages } from "@/lib/housing/conversations";
import LeadActions from "./LeadActions";
import type { HousingConversation } from "@/types/housing";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();
  const { data: row } = await supabase
    .from("housing_conversations")
    .select("*, housing_properties(title, area, city)")
    .eq("id", id)
    .maybeSingle();
  if (!row) return notFound();

  const typed = row as unknown as HousingConversation & {
    housing_properties?: { title?: string; area?: string; city?: string } | null;
  };
  const messages = await getConversationMessages(id);
  const property = typed.housing_properties;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/housing/admin/leads"
          className="text-sm text-housing-600 hover:text-housing-700"
        >
          ← Leads
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">
          {typed.lead_name ?? "Anonymous lead"}
        </h1>
        <p className="text-sm text-gray-500">
          {typed.mode === "search" ? "Search conversation" : "Property chat"}
          {property?.title ? ` · ${property.title} (${property.area})` : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <InfoCard label="Phone">{typed.lead_phone ?? "—"}</InfoCard>
        <InfoCard label="Email">{typed.lead_email ?? "—"}</InfoCard>
        <InfoCard label="Intent">{typed.lead_intent ?? "—"}</InfoCard>
      </div>

      <LeadActions
        conversationId={typed.id}
        status={typed.lead_status}
        notes={typed.lead_notes ?? ""}
      />

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Transcript</h2>
        {messages.length === 0 ? (
          <p className="text-sm text-gray-500">No messages yet.</p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => (
              <li
                key={m.id}
                className={`rounded-lg px-3 py-2 text-sm ${
                  m.role === "user"
                    ? "bg-gray-50 text-gray-900"
                    : "bg-housing-50 text-housing-900"
                }`}
              >
                <div className="text-xs uppercase tracking-wide text-gray-500 mb-0.5">
                  {m.role}
                </div>
                <div className="whitespace-pre-wrap">{m.content}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function InfoCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
      <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">
        {label}
      </div>
      <div className="font-medium">{children}</div>
    </div>
  );
}
