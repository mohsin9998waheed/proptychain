"use client";

import { ethers } from "ethers";
import deployed from "@/config/deployed.json";
import { ERC20_ABI, KYC_ABI, MARKET_ABI } from "./abi";

export const TARGET_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || deployed.chainId || 31337);
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545";

export const ADDRESSES = {
  usdc: deployed.contracts.MockUSDC,
  kyc: deployed.contracts.KYCRegistry,
  market: deployed.contracts.PropertyMarketplace,
};

export function isConfigured() {
  return ethers.isAddress(ADDRESSES.market) && ADDRESSES.market !== ethers.ZeroAddress;
}

export function getBrowserProvider() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask is not installed");
  }
  return new ethers.BrowserProvider(window.ethereum);
}

export function getReadProvider() {
  if (typeof window !== "undefined" && window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum);
  }
  return new ethers.JsonRpcProvider(RPC_URL);
}

export function marketContract(runner: ethers.ContractRunner) {
  return new ethers.Contract(ADDRESSES.market, MARKET_ABI, runner);
}

export function kycContract(runner: ethers.ContractRunner) {
  return new ethers.Contract(ADDRESSES.kyc, KYC_ABI, runner);
}

export function usdcContract(runner: ethers.ContractRunner) {
  return new ethers.Contract(ADDRESSES.usdc, ERC20_ABI, runner);
}

export function tokenContract(address: string, runner: ethers.ContractRunner) {
  return new ethers.Contract(address, ERC20_ABI, runner);
}

declare global {
  interface Window {
    ethereum?: ethers.Eip1193Provider & {
      on?: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
    };
  }
}
