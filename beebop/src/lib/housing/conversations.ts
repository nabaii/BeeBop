import { cookies } from "next/headers";
import { randomUUID, randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  HousingConversation,
  HousingConversationMessage,
  HousingConversationMode,
  HousingLeadStatus,
} from "@/types/housing";

const ANON_COOKIE = "bbh_session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/** Read (and set if missing) a stable anonymous session id for this browser. */
export async function getOrCreateAnonSessionId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(ANON_COOKIE);
  if (existing?.value) return existing.value;

  const id = `anon_${randomBytes(12).toString("hex")}`;
  jar.set(ANON_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return id;
}

export async function peekAnonSessionId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(ANON_COOKIE)?.value ?? null;
}

// ─── Upsert / resume ─────────────────────────────────────────────────────────

export interface EnsureConversationInput {
  anon_session_id: string;
  mode: HousingConversationMode;
  property_id?: string | null;
  buyer_id?: string | null;
  conversation_id?: string | null;
}

/**
 * Resume an existing conversation by id, or open a fresh one for this session.
 * Scope: one search-mode and one property-mode-per-property conversation at a time.
 */
export async function ensureConversation(
  input: EnsureConversationInput
): Promise<HousingConversation> {
  const supabase = createAdminClient();

  if (input.conversation_id) {
    const { data } = await supabase
      .from("housing_conversations")
      .select("*")
      .eq("id", input.conversation_id)
      .eq("anon_session_id", input.anon_session_id)
      .maybeSingle();
    if (data) return data as HousingConversation;
  }

  // Find recent open conversation for this session+scope
  let q = supabase
    .from("housing_conversations")
    .select("*")
    .eq("anon_session_id", input.anon_session_id)
    .eq("mode", input.mode)
    .order("last_message_at", { ascending: false })
    .limit(1);
  if (input.property_id) q = q.eq("property_id", input.property_id);
  else q = q.is("property_id", null);

  const { data: existing } = await q;
  if (existing && existing.length > 0) {
    return existing[0] as HousingConversation;
  }

  const { data: created } = await supabase
    .from("housing_conversations")
    .insert({
      id: randomUUID(),
      anon_session_id: input.anon_session_id,
      mode: input.mode,
      property_id: input.property_id ?? null,
      buyer_id: input.buyer_id ?? null,
    })
    .select()
    .maybeSingle();

  return created as HousingConversation;
}

// ─── Persist messages ────────────────────────────────────────────────────────

export async function recordMessage(input: {
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const supabase = createAdminClient();
  await supabase.from("housing_conversation_messages").insert({
    conversation_id: input.conversation_id,
    role: input.role,
    content: input.content,
    metadata: input.metadata ?? {},
  });

  const patch: Record<string, unknown> = {
    last_message_at: new Date().toISOString(),
  };

  // Increment message_count via RPC-style read-modify-write (fine at MVP scale)
  const { data: row } = await supabase
    .from("housing_conversations")
    .select("message_count, title")
    .eq("id", input.conversation_id)
    .maybeSingle();

  if (row) {
    patch.message_count = Number(row.message_count ?? 0) + 1;
    if (!row.title && input.role === "user") {
      patch.title = input.content.slice(0, 80);
    }
  }

  await supabase
    .from("housing_conversations")
    .update(patch)
    .eq("id", input.conversation_id);
}

// ─── Lead extraction ─────────────────────────────────────────────────────────

const PHONE_RE = /(?:\+?234|0)\s?[7-9]\d(?:\s?\d){8}/;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;

export interface LeadHints {
  phone?: string;
  email?: string;
  name?: string;
}

export function extractLeadHints(text: string): LeadHints {
  const out: LeadHints = {};
  const phone = text.match(PHONE_RE);
  if (phone) out.phone = phone[0].replace(/\s+/g, "");
  const email = text.match(EMAIL_RE);
  if (email) out.email = email[0];
  // Name extraction: look for "my name is X" / "I'm X" / "I am X"
  const name = text.match(/\b(?:my name is|i'm|i am)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/i);
  if (name) out.name = name[1].trim();
  return out;
}

export async function mergeLeadHints(
  conversationId: string,
  hints: LeadHints
): Promise<void> {
  if (!hints.name && !hints.email && !hints.phone) return;
  const supabase = createAdminClient();

  const { data: current } = await supabase
    .from("housing_conversations")
    .select("lead_name, lead_email, lead_phone, lead_status")
    .eq("id", conversationId)
    .maybeSingle();
  if (!current) return;

  const c = current as {
    lead_name?: string | null;
    lead_email?: string | null;
    lead_phone?: string | null;
    lead_status?: HousingLeadStatus;
  };

  const patch: Record<string, unknown> = {};
  if (hints.name && !c.lead_name) patch.lead_name = hints.name;
  if (hints.email && !c.lead_email) patch.lead_email = hints.email;
  if (hints.phone && !c.lead_phone) patch.lead_phone = hints.phone;

  // First time we capture any contact, bump status to 'qualifying'
  if ((patch.lead_phone || patch.lead_email) && c.lead_status === "new") {
    patch.lead_status = "qualifying";
  }

  if (Object.keys(patch).length === 0) return;
  await supabase.from("housing_conversations").update(patch).eq("id", conversationId);
}

export async function markLeadHot(
  conversationId: string,
  intent: string
): Promise<void> {
  const supabase = createAdminClient();
  await supabase
    .from("housing_conversations")
    .update({ lead_status: "hot" as HousingLeadStatus, lead_intent: intent })
    .eq("id", conversationId);
}

export async function markLeadBooked(
  conversationId: string,
  reference: string
): Promise<void> {
  const supabase = createAdminClient();
  await supabase
    .from("housing_conversations")
    .update({
      lead_status: "booked" as HousingLeadStatus,
      lead_intent: `Converted — ${reference}`,
    })
    .eq("id", conversationId);
}

// ─── Reads ───────────────────────────────────────────────────────────────────

export async function listConversationsForSession(
  anonSessionId: string
): Promise<HousingConversation[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("housing_conversations")
    .select("*")
    .eq("anon_session_id", anonSessionId)
    .order("last_message_at", { ascending: false })
    .limit(30);
  return (data as HousingConversation[]) ?? [];
}

export async function getConversationMessages(
  conversationId: string
): Promise<HousingConversationMessage[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("housing_conversation_messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  return (data as HousingConversationMessage[]) ?? [];
}

// ─── Admin leads ─────────────────────────────────────────────────────────────

export interface LeadRow extends HousingConversation {
  property_title?: string | null;
}

export async function listLeads(options: {
  status?: HousingLeadStatus;
  limit?: number;
}): Promise<LeadRow[]> {
  const supabase = createAdminClient();
  let q = supabase
    .from("housing_conversations")
    .select("*, housing_properties(title)")
    .order("last_message_at", { ascending: false })
    .limit(options.limit ?? 100);
  if (options.status) q = q.eq("lead_status", options.status);
  // Filter out trivially empty conversations (no contact + few messages)
  q = q.gte("message_count", 2);

  const { data, error } = await q;
  if (error) {
    console.error("[listLeads]", error.message);
    return [];
  }
  return (data ?? []).map((row) => {
    const typed = row as unknown as HousingConversation & {
      housing_properties?: { title?: string } | null;
    };
    return {
      ...typed,
      property_title: typed.housing_properties?.title ?? null,
    };
  });
}

export async function updateLead(input: {
  conversation_id: string;
  lead_status?: HousingLeadStatus;
  lead_notes?: string;
  lead_owner?: string | null;
}): Promise<boolean> {
  const supabase = createAdminClient();
  const patch: Record<string, unknown> = {};
  if (input.lead_status) patch.lead_status = input.lead_status;
  if (input.lead_notes !== undefined) patch.lead_notes = input.lead_notes;
  if (input.lead_owner !== undefined) patch.lead_owner = input.lead_owner;
  if (Object.keys(patch).length === 0) return true;

  const { error } = await supabase
    .from("housing_conversations")
    .update(patch)
    .eq("id", input.conversation_id);
  return !error;
}
