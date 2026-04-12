import { createAdminClient } from "@/lib/supabase/admin";
import { initializeTransaction } from "@/lib/payments/paystack";
import { notifyBookingConfirmed } from "@/lib/housing/notifications";
import type { HousingBooking } from "@/types/housing";

const SERVICE_FEE_RATE = 0.10; // 10% BeeBop service fee

export interface AvailabilityResult {
  available: boolean;
  conflicting_bookings?: number;
  nights?: number;
  price_per_night?: number;
  subtotal?: number;
  service_fee?: number;
  total?: number;
  message?: string;
}

/**
 * Check if a shortlet property is available for given dates.
 * Returns pricing breakdown if available.
 */
export async function checkAvailability(
  propertyId: string,
  checkIn: string,
  checkOut: string
): Promise<AvailabilityResult> {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (checkOutDate <= checkInDate) {
    return { available: false, message: "Check-out must be after check-in." };
  }

  const nights = Math.round(
    (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (nights < 1) {
    return { available: false, message: "Minimum stay is 1 night." };
  }

  const supabase = createAdminClient();

  // Check for overlapping bookings (pending_payment or confirmed or checked_in)
  const { data: conflicts, error } = await supabase
    .from("housing_bookings")
    .select("id")
    .eq("property_id", propertyId)
    .in("status", ["pending_payment", "confirmed", "checked_in"])
    .lt("check_in", checkOut)
    .gt("check_out", checkIn);

  if (error) {
    console.error("[checkAvailability]", error.message);
    return { available: false, message: "Could not check availability — please try again." };
  }

  if (conflicts && conflicts.length > 0) {
    return {
      available: false,
      conflicting_bookings: conflicts.length,
      message: `These dates are not available — the property is already booked for part or all of that period.`,
    };
  }

  // Fetch price
  const { data: prop } = await supabase
    .from("housing_properties")
    .select("price, price_period")
    .eq("id", propertyId)
    .eq("listing_type", "shortlet")
    .maybeSingle();

  if (!prop) {
    return { available: false, message: "Property not found or not a short-let listing." };
  }

  const pricePerNight = prop.price;
  const subtotal = pricePerNight * nights;
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  const total = subtotal + serviceFee;

  return {
    available: true,
    nights,
    price_per_night: pricePerNight,
    subtotal,
    service_fee: serviceFee,
    total,
  };
}

export interface CreateBookingInput {
  property_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  notes?: string;
}

export interface BookingResult {
  success: boolean;
  booking_id?: string;
  reference?: string;
  total_amount?: number;
  payment_url?: string | null;
  message?: string;
}

/**
 * Create a housing booking and initialise a Paystack payment.
 */
export async function createBooking(input: CreateBookingInput): Promise<BookingResult> {
  // Re-check availability to prevent race conditions
  const avail = await checkAvailability(input.property_id, input.check_in, input.check_out);

  if (!avail.available) {
    return { success: false, message: avail.message ?? "Dates are not available." };
  }

  const supabase = createAdminClient();
  const bookingId = crypto.randomUUID();
  const reference = `BBH-${Date.now().toString(36).toUpperCase()}`;

  const { error: insertError } = await supabase.from("housing_bookings").insert({
    id: bookingId,
    property_id: input.property_id,
    guest_name: input.guest_name,
    guest_email: input.guest_email,
    guest_phone: input.guest_phone,
    check_in: input.check_in,
    check_out: input.check_out,
    price_per_night: avail.price_per_night!,
    total_amount: avail.total!,
    service_fee: avail.service_fee!,
    status: "pending_payment",
    payment_reference: reference,
    notes: input.notes ?? null,
  });

  if (insertError) {
    console.error("[createBooking] DB insert failed:", insertError.message);
    return { success: false, message: "Failed to create booking — please try again." };
  }

  // Initialize Paystack
  let paymentUrl: string | null = null;
  if (process.env.PAYSTACK_SECRET_KEY) {
    try {
      const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/housing/payments/verify?reference=${reference}`;
      const tx = await initializeTransaction({
        email: input.guest_email,
        amountNgn: avail.total!,
        reference,
        callbackUrl,
        metadata: {
          booking_id: bookingId,
          property_id: input.property_id,
          check_in: input.check_in,
          check_out: input.check_out,
          guest_name: input.guest_name,
        },
      });
      paymentUrl = tx.authorization_url;
    } catch (err) {
      console.error("[createBooking] Paystack init failed:", err);
    }
  }

  return {
    success: true,
    booking_id: bookingId,
    reference,
    total_amount: avail.total!,
    payment_url: paymentUrl,
  };
}

/**
 * Confirm a booking after successful payment verification.
 */
export async function confirmBooking(reference: string): Promise<boolean> {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("housing_bookings")
    .update({ status: "confirmed" })
    .eq("payment_reference", reference)
    .eq("status", "pending_payment");
  if (error) return false;

  const booking = await getBookingByReference(reference);
  if (booking && booking.status === "confirmed") {
    await notifyBookingConfirmed({
      phone: booking.guest_phone,
      reference,
      guestName: booking.guest_name,
      checkIn: booking.check_in,
      checkOut: booking.check_out,
      total: Number(booking.total_amount),
    });
  }
  return true;
}

/**
 * Get a booking by payment reference.
 */
export async function getBookingByReference(reference: string): Promise<HousingBooking | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("housing_bookings")
    .select("*")
    .eq("payment_reference", reference)
    .maybeSingle();

  if (error || !data) return null;
  return data as HousingBooking;
}
