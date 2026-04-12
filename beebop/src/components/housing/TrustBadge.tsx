import type { TrustTier, VerificationStatus } from "@/types/housing";

interface TrustBadgeProps {
  tier?: TrustTier;
  verificationStatus?: VerificationStatus;
  size?: "sm" | "md";
  className?: string;
}

const TIER_COPY: Record<TrustTier, { label: string; tagline: string; classes: string; dot: string }> = {
  bronze: {
    label: "Bronze",
    tagline: "Owner-submitted",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  silver: {
    label: "Silver",
    tagline: "BeeBop-visited",
    classes: "bg-slate-100 text-slate-800 border-slate-300",
    dot: "bg-slate-500",
  },
  gold: {
    label: "Gold",
    tagline: "Title-cleared + custody",
    classes: "bg-yellow-100 text-yellow-900 border-yellow-300",
    dot: "bg-yellow-500",
  },
};

export default function TrustBadge({
  tier,
  verificationStatus,
  size = "sm",
  className = "",
}: TrustBadgeProps) {
  const resolvedTier: TrustTier = tier ?? "bronze";
  const copy = TIER_COPY[resolvedTier];
  const isPending =
    verificationStatus === "pending" || verificationStatus === "in_review";

  const padding = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${padding} ${copy.classes} ${className}`}
      title={`${copy.label} trust tier — ${copy.tagline}`}
    >
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${copy.dot}`} />
      {copy.label}
      {isPending && <span className="opacity-70 font-normal">· verifying</span>}
    </span>
  );
}

export function trustTierLabel(tier?: TrustTier): string {
  return TIER_COPY[tier ?? "bronze"].label;
}
