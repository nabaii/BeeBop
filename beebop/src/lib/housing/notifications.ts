import { sendSMS } from "@/lib/notifications/termii";
import { sendWhatsApp } from "@/lib/notifications/whatsapp";
import type { HousingTxStage } from "@/types/housing";

interface HousingBookingNotify {
  phone?: string | null;
  reference: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  total: number;
}

export async function notifyBookingConfirmed(p: HousingBookingNotify): Promise<void> {
  if (!p.phone) return;
  const msg =
    `BeeBop Housing ✅ ${p.guestName}, your booking ${p.reference} is confirmed. ` +
    `${p.checkIn} → ${p.checkOut}. Total paid ₦${p.total.toLocaleString("en-NG")} is held in BeeBop escrow. ` +
    `Check-in details will follow shortly.`;
  await Promise.allSettled([sendSMS(p.phone, msg), sendWhatsApp(p.phone, msg)]);
}

interface EscrowStageNotify {
  phone?: string | null;
  reference: string;
  propertyTitle: string;
  stage: HousingTxStage;
  amount?: number;
  note?: string;
  audience: "buyer" | "owner";
}

export async function notifyEscrowStageChange(p: EscrowStageNotify): Promise<void> {
  if (!p.phone) return;

  const msg = buildEscrowMessage(p);
  if (!msg) return;

  await Promise.allSettled([sendSMS(p.phone, msg), sendWhatsApp(p.phone, msg)]);
}

function buildEscrowMessage(p: EscrowStageNotify): string | null {
  const currency = (n?: number) => (n ? `₦${n.toLocaleString("en-NG")}` : "");

  const prefix = p.audience === "buyer" ? "BeeBop Housing" : "BeeBop Housing (Owner)";

  switch (p.stage) {
    case "reservation_paid":
      return p.audience === "buyer"
        ? `${prefix} ✅ Reservation for "${p.propertyTitle}" is locked in (ref ${p.reference}). Next step: we'll request your KYC documents.`
        : `${prefix} 🔔 A buyer has reserved "${p.propertyTitle}" (ref ${p.reference}). BeeBop is holding ${currency(p.amount)} in escrow.`;

    case "kyc_verified":
      return p.audience === "buyer"
        ? `${prefix} ✅ Your KYC for ${p.reference} is approved. Legal review is starting.`
        : `${prefix} Buyer KYC cleared for ${p.reference}. Legal review underway.`;

    case "legal_review":
      return p.audience === "buyer"
        ? `${prefix} ⚖️  Legal review started for ${p.reference}. BeeBop's partner firm is reviewing the title and agreement.`
        : null;

    case "deposit_paid":
      return p.audience === "buyer"
        ? `${prefix} ✅ Deposit received for ${p.reference}. ${currency(p.amount)} is now held in escrow. Perfection workflow begins.`
        : `${prefix} 💰 Buyer deposit received for ${p.reference}. ${currency(p.amount)} is held in escrow.`;

    case "agreement_pending":
      return p.audience === "buyer"
        ? `${prefix} 📄 Your tenancy agreement is ready for signature (ref ${p.reference}).`
        : `${prefix} 📄 Tenancy agreement ready for signature (ref ${p.reference}).`;

    case "perfection":
      return p.audience === "buyer"
        ? `${prefix} 🏛  Title perfection started for ${p.reference}. We'll update you as AGIS processes complete.`
        : null;

    case "completed":
      return p.audience === "buyer"
        ? `${prefix} 🎉 Transaction ${p.reference} is complete. Welcome to "${p.propertyTitle}".`
        : `${prefix} 🎉 Transaction ${p.reference} closed. Escrow funds have been released.`;

    case "cancelled":
      return `${prefix} ❌ Transaction ${p.reference} has been cancelled. ${p.note ?? ""}`.trim();

    case "refunded":
      return `${prefix} ↩️  ${currency(p.amount)} refunded from escrow for ${p.reference}.`;

    default:
      return null;
  }
}
