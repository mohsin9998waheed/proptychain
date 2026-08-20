"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PropertyCard } from "@/components/client/PropertyCard";
import { fetchTokenBalance, useChainData } from "@/hooks/useChainData";
import { useWallet } from "@/hooks/useWallet";
import { formatShares, formatUsdc } from "@/lib/format";

export default function PortfolioPage() {
  const { address, connect } = useWallet();
  const { properties, sales } = useChainData();
  const [balances, setBalances] = useState<Record<string, bigint>>({});

  useEffect(() => {
    if (!address) return;
    (async () => {
      const next: Record<string, bigint> = {};
      for (const p of properties) {
        next[p.id.toString()] = await fetchTokenBalance(p.token, address);
      }
      setBalances(next);
    })();
  }, [address, properties]);

  const held = properties.filter((p) => (balances[p.id.toString()] || 0n) > 0n);
  const mySales = sales.filter((s) => address && s.buyer.toLowerCase() === address.toLowerCase());

  if (!address) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-display text-4xl">Your holdings</h1>
        <p className="mt-3 text-sm text-mute">Connect a wallet to see tokenised property shares.</p>
        <button className="btn-gold mt-6" onClick={connect}>
          Connect wallet
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Investor</p>
      <h1 className="font-display text-5xl">Portfolio</h1>
      <p className="mt-2 text-sm text-mute">Share balances are read directly from each property ERC-20.</p>

      {held.length === 0 ? (
        <div className="card mt-10 p-10 text-center">
          <p className="text-mute">No shares yet.</p>
          <Link href="/marketplace" className="btn-gold mt-5 inline-flex">
            Browse offerings
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {held.map((p) => {
            const shares = balances[p.id.toString()] / 10n ** 18n;
            return (
              <div key={p.id.toString()} className="card p-6">
                <p className="font-mono text-xs text-gold">{p.symbol}</p>
                <h2 className="font-display text-3xl">{p.name}</h2>
                <p className="text-sm text-mute">{p.location}</p>
                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-mute">Shares</p>
                    <p className="text-xl">{formatShares(shares)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-mute">Mark (primary)</p>
                    <p className="text-xl">{formatUsdc(shares * p.pricePerShare)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h2 className="mt-14 font-display text-3xl">Your trades</h2>
      <div className="table-wrap mt-4">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Asset</th>
              <th>Shares</th>
              <th>Paid</th>
            </tr>
          </thead>
          <tbody>
            {mySales.map((s) => {
              const p = properties.find((x) => x.id === s.propertyId);
              return (
                <tr key={s.id.toString()}>
                  <td className="text-mute">{new Date(Number(s.timestamp) * 1000).toLocaleString()}</td>
                  <td>{p?.name || `#${s.propertyId}`}</td>
                  <td>{formatShares(s.shares)}</td>
                  <td>{formatUsdc(s.amountPaid)}</td>
                </tr>
              );
            })}
            {mySales.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-mute">
                  No trades yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
