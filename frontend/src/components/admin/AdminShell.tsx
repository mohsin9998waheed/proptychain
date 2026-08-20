"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ClipboardCheck, LayoutDashboard, LogOut, PlusSquare, Receipt } from "lucide-react";
import { Mark } from "@/components/layout/Navbar";
import { useWallet } from "@/hooks/useWallet";
import { shorten } from "@/lib/format";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/add-property", label: "List asset", icon: PlusSquare },
  { href: "/admin/kyc", label: "KYC desk", icon: ClipboardCheck },
  { href: "/admin/sales", label: "Sales ledger", icon: Receipt },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { address, isAdmin, isOfficer, connect } = useWallet();
  const allowed = isAdmin || isOfficer;

  return (
    <div className="flex min-h-screen bg-ink">
      <aside className="hidden w-64 shrink-0 border-r border-white/5 bg-navy md:flex md:flex-col">
        <Link href="/" className="flex items-center gap-3 px-5 py-6">
          <Mark />
          <div>
            <p className="font-display text-lg">ProptyChain</p>
            <p className="text-[10px] uppercase tracking-[0.22em] text-gold">Issuer console</p>
          </div>
        </Link>
        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                  active ? "bg-gold/15 text-gold-bright" : "text-mute hover:bg-white/5 hover:text-cream"
                }`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/5 p-4 text-xs text-mute">
          <p>{address ? shorten(address, 5) : "Not connected"}</p>
          <Link href="/" className="mt-2 inline-flex items-center gap-1 text-gold">
            <LogOut size={12} /> Client app
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/5 px-6 py-4 md:hidden">
          <span className="font-display text-xl">Issuer console</span>
        </header>
        <div className="flex-1 px-5 py-8 md:px-10">
          {!address ? (
            <Gate
              title="Connect an issuer wallet"
              body="Use Hardhat account #0 in MetaMask to access the admin console."
              action={<button className="btn-gold" onClick={connect}>Connect wallet</button>}
            />
          ) : !allowed ? (
            <Gate
              title="Restricted desk"
              body="This wallet does not hold the admin or KYC officer role. Import the deployer key to continue."
            />
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}

function Gate({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Access control</p>
      <h1 className="mt-3 font-display text-4xl">{title}</h1>
      <p className="mt-3 text-sm text-mute">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
