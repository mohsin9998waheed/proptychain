"use client";

import { useState } from "react";
import Link from "next/link";
import { useChainData } from "@/hooks/useChainData";
import { useToast } from "@/hooks/useToast";
import { useWallet } from "@/hooks/useWallet";
import { formatShares, formatUsdc, shorten } from "@/lib/format";
import { getBrowserProvider, marketContract } from "@/lib/contracts";

export default function AdminPropertiesPage() {
  const { properties, refresh } = useChainData();
  const { isAdmin } = useWallet();
  const { push } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(id: bigint, active: boolean) {
    setBusy(id.toString());
    try {
      const signer = await getBrowserProvider().getSigner();
      const tx = await marketContract(signer).setPropertyActive(id, !active);
      await tx.wait();
      push(active ? "Offering paused" : "Offering reopened");
      await refresh();
    } catch (e: unknown) {
      push("Update failed", e instanceof Error ? e.message : "Rejected", "err");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Inventory</p>
          <h1 className="font-display text-5xl">Properties</h1>
        </div>
        {isAdmin ? (
          <Link href="/admin/add-property" className="btn-gold">
            List asset
          </Link>
        ) : null}
      </div>

      <div className="table-wrap mt-8">
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th>Token</th>
              <th>Price</th>
              <th>Sold</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {properties.map((p) => (
              <tr key={p.id.toString()}>
                <td>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs text-mute">{p.location}</p>
                </td>
                <td>
                  <p>{p.symbol}</p>
                  <p className="font-mono text-[11px] text-mute">{shorten(p.token, 4)}</p>
                </td>
                <td>{formatUsdc(p.pricePerShare)}</td>
                <td>
                  {formatShares(p.soldShares)} / {formatShares(p.totalShares)}
                </td>
                <td>
                  <span className={p.active ? "text-good" : "text-mute"}>
                    {p.active ? "Live" : "Paused"}
                  </span>
                </td>
                <td className="text-right">
                  <button
                    className="btn-ghost px-3 py-1.5 text-xs"
                    disabled={busy === p.id.toString()}
                    onClick={() => toggle(p.id, p.active)}
                  >
                    {p.active ? "Pause" : "Resume"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
