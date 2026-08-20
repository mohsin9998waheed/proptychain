"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ethers } from "ethers";
import { useChainData, useKyc, fetchUsdcBalance } from "@/hooks/useChainData";
import { useWallet } from "@/hooks/useWallet";
import { useToast } from "@/hooks/useToast";
import { formatShares, formatUsdc, percentSold } from "@/lib/format";
import { getBrowserProvider, marketContract, usdcContract } from "@/lib/contracts";
import Link from "next/link";

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { properties, refresh } = useChainData();
  const { address, connect } = useWallet();
  const { approved } = useKyc(address);
  const { push } = useToast();
  const [qty, setQty] = useState(10);
  const [busy, setBusy] = useState(false);
  const [usdc, setUsdc] = useState(0n);

  const property = useMemo(
    () => properties.find((p) => p.id.toString() === id),
    [properties, id]
  );

  useEffect(() => {
    if (!address) return;
    fetchUsdcBalance(address).then(setUsdc).catch(() => setUsdc(0n));
  }, [address]);

  if (!property) {
    return <div className="mx-auto max-w-7xl px-5 py-20 text-mute">Loading offering…</div>;
  }

  const remaining = property.totalShares - property.soldShares;
  const cost = property.pricePerShare * BigInt(qty);
  const pct = percentSold(property.soldShares, property.totalShares);

  async function buy() {
    if (!property) return;
    if (!address) return connect();
    if (!approved) {
      push("KYC required", "Complete onboarding before you can hold shares.", "err");
      return;
    }
    setBusy(true);
    try {
      const provider = getBrowserProvider();
      const signer = await provider.getSigner();
      const usdcC = usdcContract(signer);
      const market = marketContract(signer);
      const allowance: bigint = await usdcC.allowance(address, await market.getAddress());
      if (allowance < cost) {
        const txA = await usdcC.approve(await market.getAddress(), ethers.MaxUint256);
        await txA.wait();
      }
      const tx = await market.buyShares(property.id, qty);
      await tx.wait();
      push("Subscription settled", `${qty} ${property.symbol} shares credited to your wallet.`);
      await refresh();
      setUsdc(await fetchUsdcBalance(address));
    } catch (e: unknown) {
      push("Purchase failed", e instanceof Error ? e.message : "Transaction rejected", "err");
    } finally {
      setBusy(false);
    }
  }

  async function faucet() {
    if (!address) return connect();
    setBusy(true);
    try {
      const signer = await getBrowserProvider().getSigner();
      const tx = await usdcContract(signer).faucet(ethers.parseUnits("50000", 6));
      await tx.wait();
      setUsdc(await fetchUsdcBalance(address));
      push("Faucet received", "50,000 demo USDC minted.");
    } catch (e: unknown) {
      push("Faucet failed", e instanceof Error ? e.message : "Rejected", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 lg:grid-cols-[1.4fr_0.8fr]">
      <div>
        <div className="overflow-hidden rounded-[2rem] border border-white/10">
          <img src={property.imageURI} alt={property.name} className="h-[420px] w-full object-cover" />
        </div>
        <p className="mt-8 text-[11px] uppercase tracking-[0.22em] text-gold">{property.symbol}</p>
        <h1 className="font-display text-5xl">{property.name}</h1>
        <p className="mt-2 text-mute">{property.location}</p>
        <p className="mt-6 max-w-2xl text-sm leading-7 text-cream/80">{property.description}</p>
      </div>

      <aside className="card h-fit p-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-mute">Subscribe</p>
        <p className="mt-2 font-display text-4xl text-gold-bright">{formatUsdc(property.pricePerShare)}</p>
        <p className="text-xs text-mute">per share · 1 token = 1 share</p>

        <div className="mt-6">
          <div className="mb-1.5 flex justify-between text-[11px] text-mute">
            <span>Book built</span>
            <span>
              {formatShares(property.soldShares)} / {formatShares(property.totalShares)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <label className="mt-6">Share quantity</label>
        <input
          type="number"
          min={1}
          max={Number(remaining)}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
        />

        <div className="mt-4 space-y-1 text-sm">
          <Row k="Due now" v={formatUsdc(cost)} />
          <Row k="Remaining" v={formatShares(remaining)} />
          <Row k="Your USDC" v={formatUsdc(usdc)} />
        </div>

        <button className="btn-gold mt-6 w-full" disabled={busy || !property.active} onClick={buy}>
          {busy ? "Settling…" : address ? "Buy shares" : "Connect to buy"}
        </button>
        <button className="btn-ghost mt-3 w-full" disabled={busy} onClick={faucet}>
          Mint demo USDC
        </button>
        {!approved && address ? (
          <p className="mt-4 text-center text-xs text-bad">
            Wallet is not KYC-approved. <Link href="/kyc">Start onboarding</Link>
          </p>
        ) : null}
      </aside>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-mute">{k}</span>
      <span>{v}</span>
    </div>
  );
}
