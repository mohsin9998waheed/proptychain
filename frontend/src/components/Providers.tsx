"use client";

import { ToastProvider } from "@/hooks/useToast";
import { WalletProvider } from "@/hooks/useWallet";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <WalletProvider>{children}</WalletProvider>
    </ToastProvider>
  );
}
