"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/hooks/useWallet";
import { TARGET_CHAIN_ID } from "@/lib/contracts";
import { shorten } from "@/lib/format";

const links = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/kyc", label: "Onboarding" },
];

export function Navbar() {
  const pathname = usePathname();
  const { address, connect, connecting, isAdmin, chainId } = useWallet();
  const wrongNet = Boolean(address && chainId && chainId !== TARGET_CHAIN_ID);
  const hide = pathname.startsWith("/admin");

  if (hide) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-3">
          <Mark />
          <div className="leading-tight">
            <p className="font-display text-xl tracking-wide text-cream">ProptyChain</p>
            <p className="text-[10px] uppercase tracking-[0.28em] text-gold">Asset tokenization</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm ${
                pathname.startsWith(l.href) ? "text-gold" : "text-mute hover:text-cream"
              }`}
            >
              {l.label}
            </Link>
          ))}
          {isAdmin ? (
            <Link href="/admin" className="text-sm text-gold-bright">
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-3">
          {wrongNet ? (
            <span className="hidden rounded-full border border-bad/40 px-3 py-1 text-[11px] text-bad sm:inline">
              Switch to local chain
            </span>
          ) : null}
          {address ? (
            <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 font-mono text-xs text-gold-bright">
              {shorten(address)}
            </span>
          ) : (
            <button className="btn-gold" onClick={connect} disabled={connecting}>
              {connecting ? "Connecting…" : "Connect wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" stroke="#D4AF37" strokeWidth="1.4" />
      <path d="M8 22V12l8-4 8 4v10" stroke="#F4EEE2" strokeWidth="1.5" fill="none" />
      <path d="M12 22v-6h8v6" stroke="#D4AF37" strokeWidth="1.5" fill="none" />
    </svg>
  );
}
