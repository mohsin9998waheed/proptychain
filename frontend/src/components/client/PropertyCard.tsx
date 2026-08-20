import Link from "next/link";
import { formatShares, formatUsdc, percentSold } from "@/lib/format";
import type { Property } from "@/lib/types";

export function PropertyCard({ property }: { property: Property }) {
  const pct = percentSold(property.soldShares, property.totalShares);
  const remaining = property.totalShares - property.soldShares;

  return (
    <Link
      href={`/property/${property.id.toString()}`}
      className="group card overflow-hidden transition hover:-translate-y-0.5"
    >
      <div className="relative h-56 overflow-hidden">
        <img
          src={property.imageURI}
          alt={property.name}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-ink/70 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-cream backdrop-blur">
          {property.active ? "Open" : "Closed"}
        </span>
        <span className="absolute bottom-4 left-4 font-mono text-xs text-gold">{property.symbol}</span>
      </div>
      <div className="space-y-4 p-5">
        <div>
          <h3 className="font-display text-2xl text-cream">{property.name}</h3>
          <p className="mt-1 text-sm text-mute">{property.location}</p>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-mute">Price / share</p>
            <p className="text-lg text-gold-bright">{formatUsdc(property.pricePerShare)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-[0.18em] text-mute">Available</p>
            <p className="text-sm">{formatShares(remaining)}</p>
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-[11px] text-mute">
            <span>Subscription</span>
            <span>{pct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}
