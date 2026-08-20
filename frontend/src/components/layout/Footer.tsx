"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "./Navbar";

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-white/5">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-mute">
          <Mark />
          <p className="text-xs">
            ProptyChain is a demonstration protocol. Not an offer of securities.
          </p>
        </div>
        <div className="flex gap-6 text-xs text-mute">
          <Link href="/marketplace">Markets</Link>
          <Link href="/kyc">KYC</Link>
          <Link href="/admin">Issuer desk</Link>
        </div>
      </div>
    </footer>
  );
}
