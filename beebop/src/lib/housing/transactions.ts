import { createAdminClient } from "@/lib/supabase/admin";
import { initializeTransaction } from "@/lib/payments/paystack";
import { notifyEscrowStageChange } from "@/lib/housing/notifications";
import type {
  HousingEscrowEvent,
  HousingPartyDocument,
  HousingProperty,
  HousingTransaction,
  HousingTxEventType,
  HousingTxStage,
  HousingTxType,
} from "@/types/housing";

// ─── Stage flow rules ────────────────────────────────────────────────────────

const SALE_FLOW: HousingTxStage[] = [
  "draft",
  "reservation_pending",
  "reservation_paid",
  "kyc_pending",
  "kyc_verified",
  "legal_review",
  "deposit_pending",
  "deposit_paid",
  "perfection",
  "final_payment_pending",
  "completed",
];

const RENT_FLOW: HousingTxStage[] = [
  "draft",
  "reservation_pending",
  "reservation_paid",
  "kyc_pending",
  "kyc_verified",
  "agreement_pending",
  "deposit_pending",
  "deposit_paid",
  "completed",
];

export function flowFor(type: HousingTxType): HousingTxStage[] {
  return type === "sale_purchase" ? SALE_FLOW : RENT_FLOW;
}

export function nextStage(
  type: HousingTxType,
  current: HousingTxStage
): HousingTxStage | null {
  const flow = flowFor(type);
  const idx = flow.indexOf(current);
  if (idx === -1 || idx === flow.length - 1) return null;
  return flow[idx + 1];
}

// ─── Pricing helpers ─────────────────────────────────────────────────────────

/**
 * Default reservation fee:
 *   sale  → 1% of target, capped [₦200k, ₦2M]
 *   rent  → 10% of target, capped [₦50k, ₦500k]
 */
export function defaultReservationAmount(
  type: HousingTxType,
  targetAmount: number
): number {
  if (type === "sale_purchase") {
    return Math.min(2_000_000, Math.max(200_000, Math.round(targetAmount * 0.01)));
  }
  return Math.min(500_000, Math.max(50_000, Math.round(targetAmount * 0.1)));
}

// ─── Core creation ───────────────────────────────────────────────────────────

export interface CreateTransactionInput {
  property_id: string;
  tx_type: HousingTxType;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  buyer_id?: string | null;
  notes?: string;
  /** Override default reservation amount if desired. */
  reservation_amount?: number;
}

export interface CreateTransactionResult {
  success: boolean;
  transaction?: HousingTransaction;
  payment_url?: string | null;
  message?: string;
}

export async function createTransactionAndInitiateReservation(
  input: CreateTransactionInput
): Promise<CreateTransactionResult> {
  const supabase = createAdminClient();

  const { data: property } = await supabase
    .from("housing_properties")
    .select("id, owner_id, title, listing_type, price, price_period, escrow_enabled, trust_tier, verification_status, status")
    .eq("id", input.property_id)
    .maybeSingle();

  if (!property) {
    return { success: false, message: "Property not found." };
  }

  const p = property as Pick<
    HousingProperty,
    | "id"
    | "owner_id"
    | "title"
    | "listing_type"
    | "price"
    | "price_period"
    | "escrow_enabled"
    | "trust_tier"
    | "verification_status"
    | "status"
  >;

  if (p.status !== "active") {
    return { success: false, message: "Listing is not currently active." };
  }

  if (input.tx_type === "sale_purchase" && p.listing_type !== "sale") {
    return { success: false, message: "This property is not listed for sale." };
  }
  if (
    input.tx_type === "rent_lease" &&
    p.listing_type !== "rent" &&
    p.listing_type !== "student"
  ) {
    return { success: false, message: "This property is not listed for rent." };
  }

  if (p.trust_tier !== "silver" && p.trust_tier !== "gold") {
    return {
      success: false,
      message: "This listing has not reached Silver trust yet — escrow transactions are unavailable.",
    };
  }

  if (input.tx_type === "sale_purchase" && !p.escrow_enabled) {
    return {
      success: false,
      message: "Escrow is not enabled for this sale listing.",
    };
  }

  const target = Number(p.price);
  const reservation = input.reservation_amount ?? defaultReservationAmount(input.tx_type, target);
  const reference = `BBE-${Date.now().toString(36).toUpperCase()}`;

  const { data: txRow, error: insertErr } = await supabase
    .from("housing_transactions")
    .insert({
      reference,
      tx_type: input.tx_type,
      property_id: p.id,
      owner_id: p.owner_id ?? null,
      buyer_id: input.buyer_id ?? null,
      buyer_name: input.buyer_name,
      buyer_email: input.buyer_email,
      buyer_phone: input.buyer_phone,
      target_amount: target,
      reservation_amount: reservation,
      stage: "reservation_pending",
      notes: input.notes ?? null,
      metadata: { listing_title: p.title, listing_type: p.listing_type },
    })
    .select()
    .maybeSingle();

  if (insertErr || !txRow) {
    console.error("[createTransaction] insert", insertErr?.message);
    return { success: false, message: "Failed to open transaction." };
  }

  const tx = txRow as HousingTransaction;

  await logEscrowEvent({
    transaction_id: tx.id,
    event_type: "transaction_created",
    to_stage: "reservation_pending",
    amount: reservation,
    public_note: `Reservation initiated for "${p.title}".`,
    metadata: { listing_title: p.title },
  });

  // Kick off Paystack
  let payment_url: string | null = null;
  if (process.env.PAYSTACK_SECRET_KEY) {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
      const callbackUrl = `${appUrl}/housing/payments/escrow/verify?reference=${reference}`;
      const paystackTx = await initializeTransaction({
        email: input.buyer_email,
        amountNgn: reservation,
        reference,
        callbackUrl,
        metadata: {
          housing_transaction_id: tx.id,
          property_id: p.id,
          tx_type: input.tx_type,
          buyer_name: input.buyer_name,
          kind: "housing_reservation",
        },
      });
      payment_url = paystackTx.authorization_url;

      await logEscrowEvent({
        transaction_id: tx.id,
        event_type: "payment_initiated",
        amount: reservation,
        payment_reference: reference,
        internal_note: "Paystack reservation link issued.",
      });
    } catch (err) {
      console.error("[createTransaction] paystack", err);
    }
  }

  return { success: true, transaction: tx, payment_url };
}

// ─── Stage transitions ───────────────────────────────────────────────────────

export interface AdvanceStageInput {
  transaction_id: string;
  to_stage: HousingTxStage;
  public_note?: string;
  internal_note?: string;
  amount?: number;
  actor_id?: string | null;
}

export async function advanceStage(input: AdvanceStageInput): Promise<boolean> {
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("id", input.transaction_id)
    .maybeSingle();

  if (!existing) return false;
  const tx = existing as HousingTransaction;

  if (tx.stage === input.to_stage) return true;

  const patch: Record<string, unknown> = { stage: input.to_stage };
  const now = new Date().toISOString();

  if (input.to_stage === "reservation_paid") {
    patch.reservation_paid_at = now;
    patch.escrow_balance = Number(tx.escrow_balance) + Number(tx.reservation_amount);
  }
  if (input.to_stage === "deposit_paid") {
    patch.deposit_paid_at = now;
    if (input.amount) {
      patch.escrow_balance = Number(tx.escrow_balance) + Number(input.amount);
      patch.deposit_amount = Number(tx.deposit_amount ?? 0) + Number(input.amount);
    }
  }
  if (input.to_stage === "completed") {
    patch.completed_at = now;
  }
  if (input.to_stage === "cancelled") {
    patch.cancelled_at = now;
  }
  if (input.to_stage === "refunded") {
    patch.refunded_at = now;
    patch.escrow_balance = 0;
  }

  const { error } = await supabase
    .from("housing_transactions")
    .update(patch)
    .eq("id", tx.id);

  if (error) {
    console.error("[advanceStage]", error.message);
    return false;
  }

  await logEscrowEvent({
    transaction_id: tx.id,
    event_type: "stage_advanced",
    from_stage: tx.stage,
    to_stage: input.to_stage,
    amount: input.amount,
    actor_id: input.actor_id ?? null,
    public_note: input.public_note ?? null,
    internal_note: input.internal_note ?? null,
  });

  // Notify both parties
  const meta = tx.metadata as { listing_title?: string } | null;
  const propertyTitle = meta?.listing_title ?? "your property";

  await notifyEscrowStageChange({
    phone: tx.buyer_phone,
    reference: tx.reference,
    propertyTitle,
    stage: input.to_stage,
    amount: input.amount,
    note: input.public_note ?? undefined,
    audience: "buyer",
  });

  if (tx.owner_id) {
    const { data: owner } = await supabase
      .from("housing_owner_profiles")
      .select("phone")
      .eq("id", tx.owner_id)
      .maybeSingle();

    if (owner?.phone) {
      await notifyEscrowStageChange({
        phone: owner.phone,
        reference: tx.reference,
        propertyTitle,
        stage: input.to_stage,
        amount: input.amount,
        note: input.public_note ?? undefined,
        audience: "owner",
      });
    }
  }

  return true;
}

export async function releaseEscrow(input: {
  transaction_id: string;
  actor_id?: string | null;
  internal_note?: string;
}): Promise<boolean> {
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("id", input.transaction_id)
    .maybeSingle();

  if (!existing) return false;
  const tx = existing as HousingTransaction;

  const released = Number(tx.escrow_balance);
  const now = new Date().toISOString();

  const { error } = await supabase
    .from("housing_transactions")
    .update({
      escrow_balance: 0,
      escrow_released_at: now,
      stage: "completed",
      completed_at: now,
    })
    .eq("id", tx.id);

  if (error) {
    console.error("[releaseEscrow]", error.message);
    return false;
  }

  await logEscrowEvent({
    transaction_id: tx.id,
    event_type: "funds_released",
    from_stage: tx.stage,
    to_stage: "completed",
    amount: released,
    actor_id: input.actor_id ?? null,
    public_note: `Escrow released to property owner. ₦${released.toLocaleString("en-NG")}.`,
    internal_note: input.internal_note ?? null,
  });

  const meta = tx.metadata as { listing_title?: string } | null;
  await notifyEscrowStageChange({
    phone: tx.buyer_phone,
    reference: tx.reference,
    propertyTitle: meta?.listing_title ?? "your property",
    stage: "completed",
    amount: released,
    audience: "buyer",
  });

  return true;
}

export async function refundTransaction(input: {
  transaction_id: string;
  actor_id?: string | null;
  reason: string;
}): Promise<boolean> {
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("id", input.transaction_id)
    .maybeSingle();

  if (!existing) return false;
  const tx = existing as HousingTransaction;
  const amount = Number(tx.escrow_balance);

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("housing_transactions")
    .update({
      stage: "refunded",
      escrow_balance: 0,
      refunded_at: now,
    })
    .eq("id", tx.id);

  if (error) {
    console.error("[refundTransaction]", error.message);
    return false;
  }

  await logEscrowEvent({
    transaction_id: tx.id,
    event_type: "funds_refunded",
    from_stage: tx.stage,
    to_stage: "refunded",
    amount,
    actor_id: input.actor_id ?? null,
    public_note: `Escrow refunded to buyer. Reason: ${input.reason}`,
    internal_note: input.reason,
  });

  const meta = tx.metadata as { listing_title?: string } | null;
  await notifyEscrowStageChange({
    phone: tx.buyer_phone,
    reference: tx.reference,
    propertyTitle: meta?.listing_title ?? "your property",
    stage: "refunded",
    amount,
    note: input.reason,
    audience: "buyer",
  });

  return true;
}

// ─── Payment verification ────────────────────────────────────────────────────

/** Confirm a reservation payment after Paystack verification. */
export async function confirmReservationPayment(reference: string): Promise<HousingTransaction | null> {
  const supabase = createAdminClient();
  const { data: tx } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();

  if (!tx) return null;
  const t = tx as HousingTransaction;
  if (t.stage !== "reservation_pending") return t;

  await advanceStage({
    transaction_id: t.id,
    to_stage: "reservation_paid",
    amount: Number(t.reservation_amount),
    public_note: `Reservation fee of ₦${Number(t.reservation_amount).toLocaleString("en-NG")} received.`,
  });

  const { data: refreshed } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("id", t.id)
    .maybeSingle();

  return (refreshed as HousingTransaction) ?? null;
}

// ─── Utilities ───────────────────────────────────────────────────────────────

export async function logEscrowEvent(input: {
  transaction_id: string;
  event_type: HousingTxEventType;
  from_stage?: HousingTxStage | null;
  to_stage?: HousingTxStage | null;
  amount?: number | null;
  payment_reference?: string | null;
  actor_id?: string | null;
  public_note?: string | null;
  internal_note?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const supabase = createAdminClient();
  await supabase.from("housing_escrow_events").insert({
    transaction_id: input.transaction_id,
    event_type: input.event_type,
    from_stage: input.from_stage ?? null,
    to_stage: input.to_stage ?? null,
    amount: input.amount ?? null,
    payment_reference: input.payment_reference ?? null,
    actor_id: input.actor_id ?? null,
    public_note: input.public_note ?? null,
    internal_note: input.internal_note ?? null,
    metadata: input.metadata ?? {},
  });
}

export async function getTransactionByReference(
  reference: string
): Promise<HousingTransaction | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();
  return (data as HousingTransaction) ?? null;
}

export async function getTransactionDetail(id: string): Promise<
  | {
      tx: HousingTransaction;
      events: HousingEscrowEvent[];
      documents: HousingPartyDocument[];
      property?: HousingProperty;
    }
  | null
> {
  const supabase = createAdminClient();
  const { data: tx } = await supabase
    .from("housing_transactions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!tx) return null;
  const t = tx as HousingTransaction;

  const [{ data: events }, { data: documents }, { data: property }] = await Promise.all([
    supabase
      .from("housing_escrow_events")
      .select("*")
      .eq("transaction_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("housing_party_documents")
      .select("*")
      .eq("transaction_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("housing_properties").select("*").eq("id", t.property_id).maybeSingle(),
  ]);

  return {
    tx: t,
    events: (events as HousingEscrowEvent[]) ?? [],
    documents: (documents as HousingPartyDocument[]) ?? [],
    property: (property as HousingProperty) ?? undefined,
  };
}

export async function listTransactions(options: {
  stage?: HousingTxStage;
  limit?: number;
}): Promise<(HousingTransaction & { property_title?: string })[]> {
  const supabase = createAdminClient();
  let q = supabase
    .from("housing_transactions")
    .select("*, housing_properties!inner(title, area, city)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 100);

  if (options.stage) q = q.eq("stage", options.stage);

  const { data, error } = await q;
  if (error) {
    console.error("[listTransactions]", error.message);
    return [];
  }
  return (data ?? []).map((row) => {
    const typed = row as unknown as HousingTransaction & {
      housing_properties?: { title?: string };
    };
    return { ...typed, property_title: typed.housing_properties?.title };
  });
}
