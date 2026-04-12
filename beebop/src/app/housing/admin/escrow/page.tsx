import Link from "next/link";
import { listTransactions } from "@/lib/housing/transactions";

export const dynamic = "force-dynamic";

export default async function EscrowConsolePage() {
  const txs = await listTransactions({ limit: 100 });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Escrow Transactions</h1>

      {txs.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          No transactions yet.
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Escrow</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {txs.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{tx.reference}</td>
                  <td className="px-4 py-3">{tx.property_title ?? "—"}</td>
                  <td className="px-4 py-3">{tx.buyer_name}</td>
                  <td className="px-4 py-3">
                    {tx.tx_type === "sale_purchase" ? "Sale" : "Rent"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex text-xs font-medium bg-housing-50 text-housing-700 px-2 py-0.5 rounded">
                      {tx.stage.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    ₦{Number(tx.escrow_balance).toLocaleString("en-NG")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/housing/admin/escrow/${tx.id}`}
                      className="text-housing-600 hover:text-housing-700 text-sm"
                    >
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
