"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

import { SearchableSelect } from "@/components/ui/searchable-select";
import { upsertCourierProviderAction } from "@/modules/courier/actions";

export interface CourierProviderItem {
  id: string;
  code: string;
  status: string;
}

export interface CourierManagerProps {
  providers: readonly CourierProviderItem[];
}

const INPUT_CLS =
  "w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition";
const LABEL_CLS = "block text-xs font-semibold text-slate-600 mb-1";

export function CourierManager({ providers }: CourierManagerProps) {
  const router = useRouter();
  const [code, setCode] = useState<"steadfast" | "pathao" | "redx">("steadfast");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [storeId, setStoreId] = useState("");
  const [token, setToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);

    const config: Record<string, string> = {};
    if (code === "steadfast") {
      config["apiKey"] = apiKey.trim();
      config["secretKey"] = secretKey.trim();
    } else if (code === "pathao") {
      config["accessToken"] = accessToken.trim();
      config["storeId"] = storeId.trim();
    } else {
      config["token"] = token.trim();
    }
    if (webhookSecret.trim() !== "") {
      config["webhookSecret"] = webhookSecret.trim();
    }

    const res = await upsertCourierProviderAction({
      code,
      config,
      status,
    });
    setSaving(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setApiKey("");
    setSecretKey("");
    setAccessToken("");
    setStoreId("");
    setToken("");
    setWebhookSecret("");
    setMsg({ ok: true, text: `Courier "${code}" saved (${status}).` });
    router.refresh();
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-4">
      <div>
        <h2 id="courier-heading" className="text-base font-bold text-slate-900 m-0">
          Courier Providers ({providers.length})
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 m-0">
          Add or update Steadfast, Pathao, or RedX API credentials for order booking
        </p>
      </div>

      {msg !== null && (
        <div
          role={msg.ok ? "status" : "alert"}
          className={`p-2.5 rounded border text-xs font-medium ${
            msg.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLS}>Courier Partner</label>
              <SearchableSelect
                value={code}
                onChange={(val) =>
                  setCode(val as "steadfast" | "pathao" | "redx")
                }
                options={[
                  { value: "steadfast", label: "Steadfast" },
                  { value: "pathao", label: "Pathao" },
                  { value: "redx", label: "RedX" },
                ]}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Status</label>
              <SearchableSelect
                value={status}
                onChange={(val) => setStatus(val as "active" | "inactive")}
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />
            </div>
          </div>

          {code === "steadfast" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Steadfast Api-Key *</label>
                <input
                  type="text"
                  required
                  placeholder="Api-Key"
                  className={INPUT_CLS}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Steadfast Secret-Key *</label>
                <input
                  type="password"
                  required
                  placeholder="Secret-Key"
                  className={INPUT_CLS}
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                />
              </div>
            </div>
          )}

          {code === "pathao" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Pathao Access Token *</label>
                <input
                  type="password"
                  required
                  placeholder="Bearer Token"
                  className={INPUT_CLS}
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Pathao Store ID *</label>
                <input
                  type="text"
                  required
                  placeholder="Store ID"
                  className={INPUT_CLS}
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                />
              </div>
            </div>
          )}

          {code === "redx" && (
            <div>
              <label className={LABEL_CLS}>RedX API Access Token *</label>
              <input
                type="password"
                required
                placeholder="RedX Token"
                className={INPUT_CLS}
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className={LABEL_CLS}>Webhook Secret (Optional)</label>
            <input
              type="password"
              placeholder="Optional webhook signature secret"
              className={INPUT_CLS}
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded shadow-sm transition"
          >
            {saving ? "Saving..." : "Save Courier Provider"}
          </button>
        </form>

        <div className="lg:col-span-5 border border-slate-200 rounded p-3 bg-slate-50 space-y-2">
          <div className="text-xs font-bold uppercase text-slate-500">
            Configured Providers ({providers.length})
          </div>
          {providers.length === 0 ? (
            <p className="text-xs text-slate-400 m-0">
              No courier providers configured yet. Add one on the left.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 text-xs m-0 p-0 list-none">
              {providers.map((p) => (
                <li
                  key={p.id}
                  className="py-2 flex items-center justify-between"
                >
                  <span className="font-semibold text-slate-900 uppercase">
                    {p.code}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      p.status === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {p.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
