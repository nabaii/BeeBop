import type { OrderStatus } from "@/types";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; classes: string }
> = {
  pending_payment: { label: "Pending Payment", classes: "bg-yellow-100 text-yellow-800" },
  confirmed:       { label: "Confirmed",        classes: "bg-blue-100 text-blue-800" },
  sourcing:        { label: "Sourcing",          classes: "bg-purple-100 text-purple-800" },
  in_transit:      { label: "In Transit",        classes: "bg-orange-100 text-orange-800" },
  delivered:       { label: "Delivered",         classes: "bg-green-100 text-green-800" },
  cancelled:       { label: "Cancelled",         classes: "bg-red-100 text-red-800" },
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, classes: "bg-gray-100 text-gray-700" };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}

export { STATUS_CONFIG };
