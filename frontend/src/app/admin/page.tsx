"use client";

import Link from "next/link";
import { useChainData } from "@/hooks/useChainData";
import { formatShares, formatUsdc, percentSold, shorten } from "@/lib/format";

export default function AdminOverviewPage() {
  const { properties, sales, volume, saleCount, loading } = useChainData();
  const remaining = properties.reduce((acc, p) => acc + (p.totalShares - p.soldShares), 0n);

  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Issuer desk</p>
      <h1 className="mt-1 font-display text-5xl">Overview</h1>
      <p className="mt-2 text-sm text-mute">Live figures from the marketplace contract.</p>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          { k: "Gross volume", v: loading ? "—" : formatUsdc(volume) },
          { k: "Trades", v: loading ? "—" : formatShares(saleCount) },
          { k: "Assets listed", v: String(properties.length) },
          { k: "Shares unsold", v: formatShares(remaining) },
        ].map((s) => (
          <div key={s.k} className="card px-5 py-6">
            <p className="text-[11px] uppercase tracking-[0.16em] text-mute">{s.k}</p>
            <p className="mt-2 font-display text-3xl">{s.v}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-12 font-display text-3xl">Book build</h2>
      <div className="mt-4 space-y-3">
        {properties.map((p) => {
          const pct = percentSold(p.soldShares, p.totalShares);
          return (
            <div key={p.id.toString()} className="card flex flex-col gap-3 p-5 md:flex-row md:items-center">
              <div className="md:w-64">
                <p className="font-medium">{p.name}</p>
                <p className="text-xs text-mute">{p.location}</p>
              </div>
              <div className="flex-1">
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <p className="w-24 text-right text-sm text-gold">{pct}%</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex items-center justify-between">
        <h2 className="font-display text-3xl">Latest sales</h2>
        <Link href="/admin/sales" className="text-sm text-gold">
          Ledger →
        </Link>
      </div>
      <div className="table-wrap mt-4">
        <table>
          <thead>
            <tr>
              <th>Buyer</th>
              <th>Asset</th>
              <th>Shares</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {sales.slice(0, 8).map((s) => {
              const p = properties.find((x) => x.id === s.propertyId);
              return (
                <tr key={s.id.toString()}>
                  <td className="font-mono text-xs">{shorten(s.buyer, 5)}</td>
                  <td>{p?.name || s.propertyId.toString()}</td>
                  <td>{formatShares(s.shares)}</td>
                  <td>{formatUsdc(s.amountPaid)}</td>
                </tr>
              );
            })}
            {sales.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-mute">
                  No settlements yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
