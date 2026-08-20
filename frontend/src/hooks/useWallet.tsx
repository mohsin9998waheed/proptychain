"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ethers } from "ethers";
import {
  TARGET_CHAIN_ID,
  getBrowserProvider,
  kycContract,
  marketContract,
} from "@/lib/contracts";

type WalletState = {
  address: string | null;
  chainId: number | null;
  isAdmin: boolean;
  isOfficer: boolean;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  ensureChain: () => Promise<void>;
};

const WalletContext = createContext<WalletState | null>(null);

const HARDHAT_CHAIN = {
  chainId: `0x${TARGET_CHAIN_ID.toString(16)}`,
  chainName: process.env.NEXT_PUBLIC_CHAIN_NAME || "Hardhat Local",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: [process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545"],
};

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isOfficer, setIsOfficer] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const loadRoles = useCallback(async (account: string) => {
    try {
      const provider = getBrowserProvider();
      const market = marketContract(provider);
      const kyc = kycContract(provider);
      const [adminRole, officerRole] = await Promise.all([
        market.DEFAULT_ADMIN_ROLE(),
        kyc.KYC_OFFICER_ROLE(),
      ]);
      const [admin, officer] = await Promise.all([
        market.hasRole(adminRole, account),
        kyc.hasRole(officerRole, account),
      ]);
      setIsAdmin(admin);
      setIsOfficer(officer || admin);
    } catch {
      setIsAdmin(false);
      setIsOfficer(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!window.ethereum) return;
    const provider = getBrowserProvider();
    const network = await provider.getNetwork();
    setChainId(Number(network.chainId));
    const accounts = await provider.send("eth_accounts", []);
    const next = accounts[0] ? ethers.getAddress(accounts[0]) : null;
    setAddress(next);
    if (next) await loadRoles(next);
    else {
      setIsAdmin(false);
      setIsOfficer(false);
    }
  }, [loadRoles]);

  const ensureChain = useCallback(async () => {
    if (!window.ethereum) throw new Error("MetaMask is not installed");
    try {
      await window.ethereum.request?.({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: HARDHAT_CHAIN.chainId }],
      });
    } catch (error: unknown) {
      const code = (error as { code?: number }).code;
      if (code === 4902) {
        await window.ethereum.request?.({
          method: "wallet_addEthereumChain",
          params: [HARDHAT_CHAIN],
        });
      } else {
        throw error;
      }
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      await ensureChain();
      const provider = getBrowserProvider();
      await provider.send("eth_requestAccounts", []);
      await refresh();
    } finally {
      setConnecting(false);
    }
  }, [ensureChain, refresh]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setIsAdmin(false);
    setIsOfficer(false);
  }, []);

  useEffect(() => {
    refresh();
    const eth = window.ethereum;
    if (!eth?.on) return;
    const onAccounts = () => refresh();
    const onChain = () => refresh();
    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, [refresh]);

  const value = useMemo(
    () => ({
      address,
      chainId,
      isAdmin,
      isOfficer,
      connecting,
      connect,
      disconnect,
      ensureChain,
    }),
    [address, chainId, isAdmin, isOfficer, connecting, connect, disconnect, ensureChain]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}
