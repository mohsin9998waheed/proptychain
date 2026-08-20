"use client";

import { useState } from "react";
import { useChainData } from "@/hooks/useChainData";
import { useToast } from "@/hooks/useToast";
import { useWallet } from "@/hooks/useWallet";
import { formatDate, formatShares, formatUsdc, shorten } from "@/lib/format";
import { getBrowserProvider, marketContract } from "@/lib/contracts";

export default function AdminSalesPage() {
  const { sales, properties, volume } = useChainData();
  const { address, isAdmin } = useWallet();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);

  async function withdraw() {
    if (!address) return;
    setBusy(true);
    try {
      const signer = await getBrowserProvider().getSigner();
      const tx = await marketContract(signer).withdrawProceeds(address, 0);
      await tx.wait();
      push("Proceeds withdrawn", "Demo USDC sent to the connected issuer wallet.");
    } catch (e: unknown) {
      push("Withdraw failed", e instanceof Error ? e.message : "Rejected", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Treasury</p>
          <h1 className="font-display text-5xl">Sales ledger</h1>
          <p className="mt-2 text-sm text-mute">
            Cumulative volume {formatUsdc(volume)}. Each row is an on-chain SharesPurchased event.
          </p>
        </div>
        {isAdmin ? (
          <button className="btn-gold" disabled={busy} onClick={withdraw}>
            {busy ? "Withdrawing…" : "Withdraw proceeds"}
          </button>
        ) : null}
      </div>

      <div className="table-wrap mt-8">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Time</th>
              <th>Buyer</th>
              <th>Asset</th>
              <th>Shares</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => {
              const p = properties.find((x) => x.id === s.propertyId);
              return (
                <tr key={s.id.toString()}>
                  <td className="text-mute">{s.id.toString()}</td>
                  <td className="text-xs">{formatDate(s.timestamp)}</td>
                  <td className="font-mono text-xs">{shorten(s.buyer, 5)}</td>
                  <td>{p?.name || `#${s.propertyId}`}</td>
                  <td>{formatShares(s.shares)}</td>
                  <td>{formatUsdc(s.amountPaid)}</td>
                </tr>
              );
            })}
            {sales.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-mute">
                  Waiting for the first subscription.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
