"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PropertyCard } from "@/components/client/PropertyCard";
import { useChainData } from "@/hooks/useChainData";
import { formatUsdc, formatShares } from "@/lib/format";

export default function HomePage() {
  const { properties, volume, saleCount, loading } = useChainData();
  const featured = properties.filter((p) => p.active).slice(0, 3);

  return (
    <div>
      <section className="relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2000&q=80"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/70 to-ink" />
        <div className="relative mx-auto max-w-7xl px-5 py-28 md:py-36">
          <p className="text-[11px] uppercase tracking-[0.35em] text-gold">On-chain real estate</p>
          <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.05] text-cream md:text-7xl">
            Institutional property, issued as regulated ERC-20 shares.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-mute md:text-lg">
            ProptyChain tokenises whole assets into KYC-gated fractional shares. Investors subscribe
            in USDC. Issuers list buildings, review onboarding, and reconcile the sales ledger on-chain.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/marketplace" className="btn-gold">
              View offerings <ArrowUpRight size={16} />
            </Link>
            <Link href="/kyc" className="btn-ghost">
              Complete KYC
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-12 md:grid-cols-3">
        {[
          { k: "Gross subscriptions", v: loading ? "—" : formatUsdc(volume) },
          { k: "Settled trades", v: loading ? "—" : formatShares(saleCount) },
          { k: "Live assets", v: loading ? "—" : formatShares(BigInt(properties.length)) },
        ].map((s) => (
          <div key={s.k} className="stat-grid rounded-3xl border border-white/10 px-6 py-7">
            <p className="text-[11px] uppercase tracking-[0.2em] text-mute">{s.k}</p>
            <p className="mt-2 font-display text-4xl text-cream">{s.v}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="gold-rule mb-12" />
        <div className="grid gap-10 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Onboard",
              d: "Submit identity documents. A KYC officer approves the wallet before it can hold property shares.",
            },
            {
              n: "02",
              t: "Subscribe",
              d: "Choose an offering, set a share quantity, and settle in demo USDC. Tokens are transferred atomically.",
            },
            {
              n: "03",
              t: "Hold",
              d: "Each building is its own ERC-20. Transfers remain restricted to approved investors.",
            },
          ].map((step) => (
            <div key={step.n}>
              <p className="font-display text-3xl text-gold">{step.n}</p>
              <h3 className="mt-2 font-display text-2xl">{step.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{step.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Live book</p>
            <h2 className="font-display text-4xl">Featured assets</h2>
          </div>
          <Link href="/marketplace" className="text-sm text-gold">
            All offerings →
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((p) => (
            <PropertyCard key={p.id.toString()} property={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
