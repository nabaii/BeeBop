import { createAdminClient } from "@/lib/supabase/admin";
import { checkAvailability, createBooking } from "@/lib/housing/bookings";
import { createTransactionAndInitiateReservation } from "@/lib/housing/transactions";
import type {
  CheckAvailabilityArgs,
  HousingTxType,
  InitiateBookingArgs,
  RequestSiteVisitArgs,
} from "@/types/housing";

export interface InitiateEscrowArgs {
  property_id: string;
  tx_type: HousingTxType;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  notes?: string;
}

export interface PropertyToolResult {
  data: unknown;
  paymentUrl?: string;
  bookingReference?: string;
  bookingTotalAmount?: number;
}

// ─── check_availability ───────────────────────────────────────────────────────

export async function handleCheckAvailability(
  args: CheckAvailabilityArgs
): Promise<PropertyToolResult> {
  const result = await checkAvailability(
    args.property_id,
    args.check_in,
    args.check_out
  );

  if (!result.available) {
    return {
      data: {
        available: false,
        message: result.message ?? "Not available for those dates.",
      },
    };
  }

  return {
    data: {
      available: true,
      check_in: args.check_in,
      check_out: args.check_out,
      nights: result.nights,
      price_per_night: `₦${result.price_per_night!.toLocaleString("en-NG")}`,
      subtotal: `₦${result.subtotal!.toLocaleString("en-NG")}`,
      service_fee: `₦${result.service_fee!.toLocaleString("en-NG")}`,
      total: `₦${result.total!.toLocaleString("en-NG")}`,
      note: "To confirm this booking, provide your full name, email, and phone number.",
    },
  };
}

// ─── initiate_booking ─────────────────────────────────────────────────────────

export async function handleInitiateBooking(
  args: InitiateBookingArgs
): Promise<PropertyToolResult> {
  const result = await createBooking({
    property_id: args.property_id,
    guest_name: args.guest_name,
    guest_email: args.guest_email,
    guest_phone: args.guest_phone,
    check_in: args.check_in,
    check_out: args.check_out,
    notes: args.notes,
  });

  if (!result.success) {
    return {
      data: {
        success: false,
        message: result.message ?? "Failed to create booking. Please try again.",
      },
    };
  }

  return {
    data: {
      success: true,
      booking_reference: result.reference,
      booking_id: result.booking_id,
      total_amount: `₦${result.total_amount!.toLocaleString("en-NG")}`,
      payment_url: result.payment_url ?? null,
      next_step: result.payment_url
        ? "Booking created. The guest should click 'Pay Now' to complete the booking."
        : "Booking recorded. BeeBop will follow up with a payment link shortly.",
    },
    paymentUrl: result.payment_url ?? undefined,
    bookingReference: result.reference,
    bookingTotalAmount: result.total_amount,
  };
}

// ─── request_site_visit ───────────────────────────────────────────────────────

export async function handleRequestSiteVisit(
  args: RequestSiteVisitArgs
): Promise<PropertyToolResult> {
  const supabase = createAdminClient();

  const { error } = await supabase.from("housing_visit_requests").insert({
    property_id: args.property_id,
    requester_name: args.requester_name,
    requester_phone: args.requester_phone,
    requester_email: args.requester_email ?? null,
    preferred_date: args.preferred_date ?? null,
    notes: args.notes ?? null,
    status: "pending",
  });

  if (error) {
    console.error("[handleRequestSiteVisit]", error.message);
    return {
      data: {
        success: false,
        message: "Failed to record visit request. Please try again.",
      },
    };
  }

  return {
    data: {
      success: true,
      message: "Site visit request submitted.",
      next_steps: [
        "BeeBop will assign a vetted estate agent in that area.",
        "You will receive a call or SMS to confirm the visit time.",
        `Preferred date: ${args.preferred_date ?? "flexible"}.`,
      ],
    },
  };
}

// ─── initiate_escrow_reservation ─────────────────────────────────────────────

export async function handleInitiateEscrowReservation(
  args: InitiateEscrowArgs
): Promise<PropertyToolResult> {
  const result = await createTransactionAndInitiateReservation({
    property_id: args.property_id,
    tx_type: args.tx_type,
    buyer_name: args.buyer_name,
    buyer_email: args.buyer_email,
    buyer_phone: args.buyer_phone,
    notes: args.notes,
  });

  if (!result.success || !result.transaction) {
    return {
      data: {
        success: false,
        message: result.message ?? "Could not open an escrow transaction.",
      },
    };
  }

  const tx = result.transaction;
  return {
    data: {
      success: true,
      reference: tx.reference,
      transaction_id: tx.id,
      reservation_amount: `₦${Number(tx.reservation_amount).toLocaleString("en-NG")}`,
      target_amount: `₦${Number(tx.target_amount).toLocaleString("en-NG")}`,
      payment_url: result.payment_url ?? null,
      next_step: result.payment_url
        ? "Share the payment link. Once the reservation fee is paid, funds go into BeeBop escrow and BeeBop opens the KYC step."
        : "Transaction recorded. BeeBop will follow up with a payment link.",
    },
    paymentUrl: result.payment_url ?? undefined,
    bookingReference: tx.reference,
    bookingTotalAmount: Number(tx.reservation_amount),
  };
}
