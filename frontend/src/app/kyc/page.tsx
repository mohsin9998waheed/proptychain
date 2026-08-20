"use client";

import { useState } from "react";
import { useKyc } from "@/hooks/useChainData";
import { useToast } from "@/hooks/useToast";
import { useWallet } from "@/hooks/useWallet";
import { formatDate } from "@/lib/format";
import { KYC_LABELS } from "@/lib/types";
import { getBrowserProvider, kycContract } from "@/lib/contracts";

export default function KycPage() {
  const { address, connect } = useWallet();
  const { record, approved, refresh } = useKyc(address);
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    country: "",
    documentHash: "",
  });

  const status = record?.status ?? 0;
  const canSubmit = status === 0 || status === 3;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return connect();
    setBusy(true);
    try {
      const signer = await getBrowserProvider().getSigner();
      const tx = await kycContract(signer).submitKYC(form.fullName, form.country, form.documentHash);
      await tx.wait();
      push("KYC submitted", "An officer will review your file on the issuer desk.");
      await refresh();
    } catch (err: unknown) {
      push("Submission failed", err instanceof Error ? err.message : "Rejected", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-5 py-14 lg:grid-cols-2">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Compliance</p>
        <h1 className="mt-2 font-display text-5xl">Investor onboarding</h1>
        <p className="mt-4 text-sm leading-7 text-mute">
          Property share tokens only transfer between KYC-approved wallets. Submit a name, jurisdiction,
          and a document reference (use an IPFS CID or a placeholder hash for the local demo).
        </p>
        <div className="card mt-8 p-6">
          <p className="text-[11px] uppercase tracking-[0.18em] text-mute">Current status</p>
          <p className={`mt-2 font-display text-3xl ${approved ? "text-good" : "text-gold-bright"}`}>
            {KYC_LABELS[status]}
          </p>
          {record?.rejectionReason ? (
            <p className="mt-2 text-sm text-bad">Reason: {record.rejectionReason}</p>
          ) : null}
          {record && Number(record.submittedAt) > 0 ? (
            <p className="mt-2 text-xs text-mute">Submitted {formatDate(record.submittedAt)}</p>
          ) : null}
        </div>
      </div>

      <form className="card p-7" onSubmit={submit}>
        <h2 className="font-display text-2xl">KYC file</h2>
        <div className="mt-5 space-y-4">
          <div>
            <label>Legal name</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="As it appears on your passport"
            />
          </div>
          <div>
            <label>Country of residence</label>
            <input
              required
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              placeholder="United Arab Emirates"
            />
          </div>
          <div>
            <label>Document hash / CID</label>
            <input
              required
              value={form.documentHash}
              onChange={(e) => setForm({ ...form, documentHash: e.target.value })}
              placeholder="ipfs://bafy… or demo-passport-001"
            />
          </div>
        </div>
        <button className="btn-gold mt-6 w-full" disabled={busy || !canSubmit} type="submit">
          {!address ? "Connect wallet" : busy ? "Submitting…" : "Submit for review"}
        </button>
        {!canSubmit ? (
          <p className="mt-3 text-center text-xs text-mute">
            A file is already pending or approved for this wallet.
          </p>
        ) : null}
      </form>
    </div>
  );
}
