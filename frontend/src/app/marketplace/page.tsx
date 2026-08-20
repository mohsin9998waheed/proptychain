"use client";

import { PropertyCard } from "@/components/client/PropertyCard";
import { useChainData } from "@/hooks/useChainData";

export default function MarketplacePage() {
  const { properties, loading, error } = useChainData();

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <p className="text-[11px] uppercase tracking-[0.28em] text-gold">Primary market</p>
      <h1 className="mt-2 font-display text-5xl">Tokenised offerings</h1>
      <p className="mt-3 max-w-2xl text-sm text-mute">
        Each listing is a separate ERC-20 share class. Subscriptions settle against demo USDC after KYC
        approval.
      </p>

      {error ? <p className="mt-8 text-sm text-bad">{error}</p> : null}
      {loading ? <p className="mt-10 text-mute">Loading book…</p> : null}

      <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {properties.map((p) => (
          <PropertyCard key={p.id.toString()} property={p} />
        ))}
      </div>
    </div>
  );
}
