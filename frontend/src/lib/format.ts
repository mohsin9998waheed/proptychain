import { formatUnits, parseUnits } from "ethers";

export const USDC_DECIMALS = 6;

export function formatUsdc(value: bigint | string | number, digits = 0) {
  const n = Number(formatUnits(value, USDC_DECIMALS));
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
  });
}

export function parseUsdc(value: string) {
  return parseUnits(value || "0", USDC_DECIMALS);
}

export function formatShares(value: bigint | number) {
  return Number(value).toLocaleString("en-US");
}

export function percentSold(sold: bigint, total: bigint) {
  if (total === 0n) return 0;
  return Number((sold * 1000n) / total) / 10;
}

export function shorten(addr?: string, size = 4) {
  if (!addr) return "";
  return `${addr.slice(0, size + 2)}…${addr.slice(-size)}`;
}

export function formatDate(ts: bigint | number) {
  const n = Number(ts);
  if (!n) return "—";
  return new Date(n * 1000).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function explorerTx(_hash: string) {
  return "#";
}
