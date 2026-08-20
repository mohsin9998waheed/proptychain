"use client";

import { useCallback, useEffect, useState } from "react";
import { getReadProvider, isConfigured, kycContract, marketContract, tokenContract, usdcContract } from "@/lib/contracts";
import type { KycRecord, Property, Sale } from "@/lib/types";

export function useChainData() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [volume, setVolume] = useState(0n);
  const [saleCount, setSaleCount] = useState(0n);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isConfigured()) {
      setError("Contracts are not deployed. Run npm run deploy:local.");
      setLoading(false);
      return;
    }
    try {
      const provider = getReadProvider();
      const market = marketContract(provider);
      const [list, recent, vol, count] = await Promise.all([
        market.getProperties(),
        market.getSales(0, 50),
        market.totalVolume(),
        market.saleCount(),
      ]);
      setProperties(list as Property[]);
      setSales(recent as Sale[]);
      setVolume(vol);
      setSaleCount(count);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load chain data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { properties, sales, volume, saleCount, loading, error, refresh };
}

export function useKyc(address?: string | null) {
  const [record, setRecord] = useState<KycRecord | null>(null);
  const [approved, setApproved] = useState(false);

  const refresh = useCallback(async () => {
    if (!address || !isConfigured()) {
      setRecord(null);
      setApproved(false);
      return;
    }
    const provider = getReadProvider();
    const kyc = kycContract(provider);
    const [rec, ok] = await Promise.all([kyc.getRecord(address), kyc.isApproved(address)]);
    setRecord(rec as KycRecord);
    setApproved(ok);
  }, [address]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { record, approved, refresh };
}

export async function fetchTokenBalance(token: string, account: string) {
  const provider = getReadProvider();
  const erc = tokenContract(token, provider);
  return (await erc.balanceOf(account)) as bigint;
}

export async function fetchUsdcBalance(account: string) {
  const provider = getReadProvider();
  const erc = usdcContract(provider);
  return (await erc.balanceOf(account)) as bigint;
}
