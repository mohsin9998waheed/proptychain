"use client";

import { useCallback, useEffect, useState } from "react";
import { getBrowserProvider, getReadProvider, kycContract } from "@/lib/contracts";
import { useToast } from "@/hooks/useToast";
import { formatDate, shorten } from "@/lib/format";
import { KYC_LABELS, type KycRecord } from "@/lib/types";

type Row = { account: string; record: KycRecord };

export default function AdminKycPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<"all" | "1" | "2" | "3">("all");
  const [reason, setReason] = useState("Documents incomplete");
  const { push } = useToast();

  const load = useCallback(async () => {
    const provider = getReadProvider();
    const kyc = kycContract(provider);
    const applicants: string[] = await kyc.getApplicants();
    const list: Row[] = [];
    for (const account of applicants) {
      list.push({ account, record: (await kyc.getRecord(account)) as KycRecord });
    }
    setRows(list.reverse());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(account: string, approve: boolean) {
    try {
      const signer = await getBrowserProvider().getSigner();
      const kyc = kycContract(signer);
      const tx = approve ? await kyc.approveKYC(account) : await kyc.rejectKYC(account, reason);
      await tx.wait();
      push(approve ? "Investor approved" : "File rejected");
      await load();
    } catch (e: unknown) {
      push("KYC action failed", e instanceof Error ? e.message : "Rejected", "err");
    }
  }

  const visible = rows.filter((r) => filter === "all" || String(r.record.status) === filter);

  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Compliance</p>
      <h1 className="font-display text-5xl">KYC desk</h1>
      <p className="mt-2 text-sm text-mute">Approve or reject investor wallets before they can buy or hold shares.</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {[
          ["all", "All"],
          ["1", "Pending"],
          ["2", "Approved"],
          ["3", "Rejected"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={filter === id ? "btn-gold" : "btn-ghost"}
            onClick={() => setFilter(id as typeof filter)}
          >
            {label}
          </button>
        ))}
        <input
          className="ml-auto max-w-xs"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Rejection reason"
        />
      </div>

      <div className="table-wrap mt-6">
        <table>
          <thead>
            <tr>
              <th>Wallet</th>
              <th>Name</th>
              <th>Country</th>
              <th>Document</th>
              <th>Status</th>
              <th>Submitted</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.account}>
                <td className="font-mono text-xs">{shorten(row.account, 5)}</td>
                <td>{row.record.fullName || "—"}</td>
                <td>{row.record.country || "—"}</td>
                <td className="max-w-[140px] truncate text-xs text-mute">{row.record.documentHash}</td>
                <td>{KYC_LABELS[row.record.status]}</td>
                <td className="text-xs text-mute">{formatDate(row.record.submittedAt)}</td>
                <td className="text-right">
                  {row.record.status === 1 ? (
                    <div className="flex justify-end gap-2">
                      <button className="btn-gold px-3 py-1.5 text-xs" onClick={() => act(row.account, true)}>
                        Approve
                      </button>
                      <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => act(row.account, false)}>
                        Reject
                      </button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
            {visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-mute">
                  No files in this view.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
