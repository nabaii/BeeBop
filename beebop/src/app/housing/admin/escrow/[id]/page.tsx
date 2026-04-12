import { notFound } from "next/navigation";
import Link from "next/link";
import { getTransactionDetail, flowFor } from "@/lib/housing/transactions";
import EscrowActions from "./EscrowActions";

export const dynamic = "force-dynamic";

export default async function EscrowDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getTransactionDetail(id);
  if (!detail) return notFound();

  const { tx, events, documents, property } = detail;
  const flow = flowFor(tx.tx_type);
  const currentIdx = flow.indexOf(tx.stage);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/housing/admin/escrow"
            className="text-sm text-housing-600 hover:text-housing-700"
          >
            ← Escrow
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">
            {property?.title ?? "Transaction"}
          </h1>
          <p className="text-sm text-gray-500 font-mono">{tx.reference}</p>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wide text-gray-500">
            Escrow balance
          </div>
          <div className="text-2xl font-bold text-housing-700">
            ₦{Number(tx.escrow_balance).toLocaleString("en-NG")}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InfoCard label="Buyer">
          <div>{tx.buyer_name}</div>
          <div className="text-gray-500">{tx.buyer_email}</div>
          <div className="text-gray-500">{tx.buyer_phone}</div>
        </InfoCard>
        <InfoCard label="Amounts">
          <div>
            Target: ₦{Number(tx.target_amount).toLocaleString("en-NG")}
          </div>
          <div>
            Reservation: ₦
            {Number(tx.reservation_amount).toLocaleString("en-NG")}
          </div>
          {tx.deposit_amount ? (
            <div>
              Deposit: ₦{Number(tx.deposit_amount).toLocaleString("en-NG")}
            </div>
          ) : null}
        </InfoCard>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          Stage timeline
        </h2>
        <ol className="flex flex-wrap gap-2">
          {flow.map((s, i) => (
            <li
              key={s}
              className={`text-xs px-2 py-1 rounded border ${
                i < currentIdx
                  ? "bg-green-50 text-green-700 border-green-200"
                  : i === currentIdx
                    ? "bg-housing-50 text-housing-700 border-housing-300 font-semibold"
                    : "bg-gray-50 text-gray-500 border-gray-200"
              }`}
            >
              {s.replace(/_/g, " ")}
            </li>
          ))}
        </ol>
      </div>

      <EscrowActions
        transactionId={tx.id}
        currentStage={tx.stage}
        txType={tx.tx_type}
      />

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          Escrow events
        </h2>
        {events.length === 0 ? (
          <p className="text-sm text-gray-500">No events yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {events.map((e) => (
              <li key={e.id} className="py-3 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-900">
                    {e.event_type.replace(/_/g, " ")}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(e.created_at).toLocaleString("en-NG")}
                  </span>
                </div>
                {e.public_note && (
                  <p className="text-gray-600 mt-1">{e.public_note}</p>
                )}
                {e.internal_note && (
                  <p className="text-xs text-gray-400 mt-1">
                    (internal) {e.internal_note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {documents.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">
            Party documents
          </h2>
          <ul className="divide-y divide-gray-100">
            {documents.map((d) => (
              <li key={d.id} className="py-2 text-sm flex justify-between">
                <span>
                  {d.document_name}{" "}
                  <span className="text-xs text-gray-400">
                    ({d.document_type.replace(/_/g, " ")})
                  </span>
                </span>
                <span className="text-xs uppercase tracking-wide text-gray-500">
                  {d.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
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
    <div className="bg-white border border-gray-200 rounded-xl p-5 text-sm text-gray-700">
      <div className="text-xs uppercase tracking-wide text-gray-500 mb-2">
        {label}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}
