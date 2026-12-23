"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  addBlacklistAction,
  removeBlacklistAction,
  reviewFraudCheckAction,
  updateFraudRuleAction,
} from "@/modules/fraud/actions";
import type { FraudSignalResult } from "@/modules/fraud/schema";
import { DEFAULT_FRAUD_RULES } from "@/modules/fraud/service";

export interface FraudCheckItem {
  id: string;
  orderId: string;
  orderNumber: string | null;
  customerPhone: string | null;
  score: number;
  decision: string;
  signals: readonly FraudSignalResult[];
  createdAt: string;
}

export interface BlacklistItem {
  id: string;
  type: string;
  value: string;
  reason: string;
}

export interface FraudRuleItem {
  key: string;
  weight: number;
  enabled: boolean;
}

export interface FraudManagerProps {
  checks: readonly FraudCheckItem[];
  rules: readonly FraudRuleItem[];
  entries: readonly BlacklistItem[];
}

const INPUT_CLS =
  "w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition";
const LABEL_CLS = "block text-xs font-semibold text-slate-600 mb-1";

export function FraudManager({ checks, rules, entries }: FraudManagerProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [blType, setBlType] = useState<"phone" | "ip" | "email" | "device" | "address">("phone");
  const [blValue, setBlValue] = useState("");
  const [blReason, setBlReason] = useState("");
  const [addingBl, setAddingBl] = useState(false);

  const mergedRules = DEFAULT_FRAUD_RULES.map((def) => {
    const found = rules.find((r) => r.key === def.key);
    return found ?? { key: def.key, weight: def.weight, enabled: def.enabled };
  });
  const [ruleDrafts, setRuleDrafts] = useState<Record<string, { weight: number; enabled: boolean }>>(
    () =>
      Object.fromEntries(
        mergedRules.map((r) => [r.key, { weight: r.weight, enabled: r.enabled }]),
      ),
  );

  async function handleReview(checkId: string, decision: "approve" | "reject") {
    setBusyId(checkId);
    setMsg(null);
    const res = await reviewFraudCheckAction({ fraudCheckId: checkId, decision });
    setBusyId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setMsg({
      ok: true,
      text: `Order ${decision === "approve" ? "approved & confirmed" : "rejected & cancelled"}.`,
    });
    router.refresh();
  }

  async function handleAddBlacklist(e: FormEvent) {
    e.preventDefault();
    setAddingBl(true);
    setMsg(null);
    const res = await addBlacklistAction({
      type: blType,
      value: blValue,
      reason: blReason,
    });
    setAddingBl(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setBlValue("");
    setBlReason("");
    setMsg({ ok: true, text: "Added to blacklist." });
    router.refresh();
  }

  async function handleRemoveBlacklist(id: string) {
    setBusyId(id);
    setMsg(null);
    const res = await removeBlacklistAction({ id });
    setBusyId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setMsg({ ok: true, text: "Removed from blacklist." });
    router.refresh();
  }

  async function handleSaveRule(key: string) {
    const draft = ruleDrafts[key];
    if (!draft) return;
    setBusyId(key);
    setMsg(null);
    const res = await updateFraudRuleAction({
      key,
      weight: draft.weight,
      enabled: draft.enabled,
    });
    setBusyId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setMsg({ ok: true, text: `Rule "${key}" updated.` });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {msg !== null && (
        <div
          role={msg.ok ? "status" : "alert"}
          className={`p-3 rounded border text-xs font-medium ${
            msg.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="bg-white border border-slate-200/80 rounded shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200/80">
          <h2 id="fraud-heading" className="text-lg font-bold text-slate-900 m-0">
            Fraud Checks &amp; Flagged Orders ({checks.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 m-0">
            Orders are automatically scored on checkout. Approve or reject held orders below.
          </p>
        </div>

        {checks.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">
            No fraud checks recorded yet. New checkout orders will be scored automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                <tr>
                  <th className="py-2.5 px-4">Order</th>
                  <th className="py-2.5 px-4">Score / Risk</th>
                  <th className="py-2.5 px-4">Signals</th>
                  <th className="py-2.5 px-4">Decision</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {checks.map((c) => {
                  const matchedSignals = c.signals.filter((s) => s.matched);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <Link
                          href={`/admin/orders/${c.orderId}`}
                          className="font-semibold text-indigo-600 hover:underline"
                        >
                          {c.orderNumber ?? c.orderId.slice(0, 8)}
                        </Link>
                        {c.customerPhone && (
                          <div className="text-[11px] text-slate-400">
                            {c.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-bold text-slate-900">{c.score}</span>
                      </td>
                      <td className="py-2.5 px-4 max-w-xs">
                        {matchedSignals.length === 0 ? (
                          <span className="text-slate-400">Clean</span>
                        ) : (
                          matchedSignals.map((s) => s.reason).join(", ")
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            c.decision === "hold" || c.decision === "rejected"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : c.decision === "sms_verify"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {c.decision}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => handleReview(c.id, "approve")}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded font-semibold transition"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => handleReview(c.id, "reject")}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded font-semibold transition"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 m-0">
            Blacklist ({entries.length})
          </h3>
          <form onSubmit={handleAddBlacklist} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
            <div className="sm:col-span-3">
              <label className={LABEL_CLS}>Type</label>
              <SearchableSelect
                value={blType}
                onChange={(v) =>
                  setBlType(v as "phone" | "ip" | "email" | "device" | "address")
                }
                options={[
                  { value: "phone", label: "Phone" },
                  { value: "ip", label: "IP" },
                  { value: "email", label: "Email" },
                  { value: "address", label: "Address" },
                  { value: "device", label: "Device" },
                ]}
              />
            </div>
            <div className="sm:col-span-4">
              <label className={LABEL_CLS}>Value</label>
              <input
                type="text"
                required
                placeholder="017..."
                className={INPUT_CLS}
                value={blValue}
                onChange={(e) => setBlValue(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL_CLS}>Reason</label>
              <input
                type="text"
                required
                placeholder="Fake order"
                className={INPUT_CLS}
                value={blReason}
                onChange={(e) => setBlReason(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={addingBl}
                className="w-full h-[34px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded"
              >
                {addingBl ? "..." : "Block"}
              </button>
            </div>
          </form>

          {entries.length === 0 ? (
            <p className="text-xs text-slate-400 m-0">No blacklisted entries.</p>
          ) : (
            <ul className="divide-y divide-slate-100 m-0 p-0 list-none text-xs">
              {entries.map((e) => (
                <li key={e.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <strong className="text-slate-900 uppercase">{e.type}:</strong>{" "}
                    <span className="font-mono">{e.value}</span>{" "}
                    <span className="text-slate-400">({e.reason})</span>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === e.id}
                    onClick={() => handleRemoveBlacklist(e.id)}
                    className="text-rose-600 hover:underline font-semibold shrink-0"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900 m-0">
            Fraud Rule Weights
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {mergedRules.map((r) => {
              const draft = ruleDrafts[r.key] ?? {
                weight: r.weight,
                enabled: r.enabled,
              };
              return (
                <div
                  key={r.key}
                  className="py-2 flex items-center justify-between gap-3"
                >
                  <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.enabled}
                      onChange={(e) =>
                        setRuleDrafts((prev) => ({
                          ...prev,
                          [r.key]: { ...draft, enabled: e.target.checked },
                        }))
                      }
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span className="font-mono">{r.key}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draft.weight}
                      onChange={(e) =>
                        setRuleDrafts((prev) => ({
                          ...prev,
                          [r.key]: {
                            ...draft,
                            weight: Math.max(
                              0,
                              Math.min(100, Number.parseInt(e.target.value || "0", 10) || 0),
                            ),
                          },
                        }))
                      }
                      className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-center"
                    />
                    <button
                      type="button"
                      disabled={busyId === r.key}
                      onClick={() => handleSaveRule(r.key)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
