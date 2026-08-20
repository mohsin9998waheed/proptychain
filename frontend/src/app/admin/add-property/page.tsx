"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/useToast";
import { getBrowserProvider, marketContract } from "@/lib/contracts";
import { parseUsdc } from "@/lib/format";

const empty = {
  name: "",
  symbol: "",
  location: "",
  description: "",
  imageURI: "",
  totalShares: "10000",
  pricePerShare: "250",
};

export default function AddPropertyPage() {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  function set<K extends keyof typeof empty>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const signer = await getBrowserProvider().getSigner();
      const tx = await marketContract(signer).addProperty(
        form.name,
        form.symbol.toUpperCase(),
        form.location,
        form.description,
        form.imageURI,
        BigInt(form.totalShares),
        parseUsdc(form.pricePerShare)
      );
      await tx.wait();
      push("Asset listed", `${form.name} is now live on the primary market.`);
      router.push("/admin/properties");
    } catch (err: unknown) {
      push("Listing failed", err instanceof Error ? err.message : "Rejected", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Origination</p>
      <h1 className="font-display text-5xl">List a property</h1>
      <p className="mt-2 text-sm text-mute">
        Deploys a fresh KYC-gated ERC-20 and mints the full share supply to the marketplace vault.
      </p>

      <form className="card mt-8 grid gap-5 p-7 md:grid-cols-2" onSubmit={submit}>
        <Field label="Property name" value={form.name} onChange={(v) => set("name", v)} />
        <Field label="Token symbol" value={form.symbol} onChange={(v) => set("symbol", v)} />
        <div className="md:col-span-2">
          <Field label="Location" value={form.location} onChange={(v) => set("location", v)} />
        </div>
        <div className="md:col-span-2">
          <label>Description</label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>
        <div className="md:col-span-2">
          <Field
            label="Image URL"
            value={form.imageURI}
            onChange={(v) => set("imageURI", v)}
            placeholder="https://…"
          />
        </div>
        <Field
          label="Total shares"
          value={form.totalShares}
          onChange={(v) => set("totalShares", v)}
          type="number"
        />
        <Field
          label="Price per share (USDC)"
          value={form.pricePerShare}
          onChange={(v) => set("pricePerShare", v)}
        />
        <div className="md:col-span-2">
          <button className="btn-gold" disabled={busy} type="submit">
            {busy ? "Deploying token…" : "Publish offering"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label>{label}</label>
      <input required type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
