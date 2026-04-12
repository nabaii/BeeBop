import Link from "next/link";
import { listOpenCases } from "@/lib/housing/verification";
import TrustBadge from "@/components/housing/TrustBadge";

export const dynamic = "force-dynamic";

export default async function VerificationListPage() {
  const cases = await listOpenCases();

  const openCases = cases.filter(
    (c) => c.status === "pending" || c.status === "in_review"
  );
  const closedCases = cases.filter(
    (c) => c.status !== "pending" && c.status !== "in_review"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Verification queue</h1>
        <p className="text-sm text-gray-500 mt-1">
          Owner-submitted listings awaiting BeeBop trust verification.
        </p>
      </div>

      <Section title={`Open (${openCases.length})`}>
        {openCases.length === 0 ? (
          <Empty label="Nothing waiting for review." />
        ) : (
          openCases.map((c) => <CaseRow key={c.id} row={c} />)
        )}
      </Section>

      <Section title={`Recently closed (${closedCases.length})`}>
        {closedCases.length === 0 ? (
          <Empty label="No closed cases yet." />
        ) : (
          closedCases.slice(0, 20).map((c) => <CaseRow key={c.id} row={c} />)
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">
        {title}
      </h2>
      <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
        {children}
      </div>
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return <p className="px-5 py-6 text-sm text-gray-500 text-center">{label}</p>;
}

interface CaseRowData {
  id: string;
  property_id: string;
  target_tier: "bronze" | "silver" | "gold";
  status: string;
  property_title: string;
  property_area: string;
  created_at: string;
  summary?: string | null;
}

function CaseRow({ row }: { row: CaseRowData }) {
  return (
    <Link
      href={`/housing/admin/verification/${row.id}`}
      className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-gray-50 transition-colors"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-semibold text-sm text-gray-900 truncate">
            {row.property_title}
          </p>
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
            → {row.target_tier}
          </span>
          <TrustBadge tier={row.target_tier} />
        </div>
        <p className="text-xs text-gray-500">
          {row.property_area} · submitted {new Date(row.created_at).toLocaleDateString()}
        </p>
        {row.summary && (
          <p className="text-xs text-gray-400 italic line-clamp-1 mt-1">
            {row.summary}
          </p>
        )}
      </div>
      <StatusPill status={row.status} />
    </Link>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-blue-50 text-blue-700",
    in_review: "bg-amber-50 text-amber-700",
    verified: "bg-emerald-50 text-emerald-700",
    rejected: "bg-red-50 text-red-700",
    expired: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`text-[11px] font-medium px-2 py-1 rounded-full whitespace-nowrap ${
        map[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
