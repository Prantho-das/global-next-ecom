"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

import { SearchableSelect } from "@/components/ui/searchable-select";
import { enqueueCourierBookingAction } from "@/modules/courier/actions";
import { transitionOrderAction } from "@/modules/order/actions";
import { ORDER_STATUSES } from "@/modules/order/service";

export interface OrderActionsPanelProps {
  orderId: string;
  currentStatus: string;
}

export function OrderActionsPanel({
  orderId,
  currentStatus,
}: OrderActionsPanelProps) {
  const router = useRouter();
  const [toStatus, setToStatus] = useState(currentStatus);
  const [statusBusy, setStatusBusy] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleStatusSubmit(e: FormEvent) {
    e.preventDefault();
    setStatusBusy(true);
    setMsg(null);
    const res = await transitionOrderAction({ orderId, toStatus });
    setStatusBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setMsg({ ok: true, text: `Order status updated to ${toStatus}.` });
    router.refresh();
  }

  async function handleCourierBook() {
    setBookingBusy(true);
    setMsg(null);
    const res = await enqueueCourierBookingAction({ orderId });
    setBookingBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setMsg({
      ok: true,
      text: `Booked with ${res.data.provider}: ${res.data.trackingCode}`,
    });
    router.refresh();
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-4">
      <h3 className="text-base font-bold text-slate-900 m-0">Actions</h3>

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

      <form onSubmit={handleStatusSubmit} className="space-y-3">
        <label
          htmlFor="ord-status-sel"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          Transition Status
        </label>
        <SearchableSelect
          id="ord-status-sel"
          value={toStatus}
          onChange={setToStatus}
          triggerClassName="h-[38px] px-3.5"
          options={ORDER_STATUSES.map((st) => ({ value: st, label: st }))}
        />
        <button
          type="submit"
          disabled={statusBusy}
          className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm rounded shadow-md shadow-indigo-600/25 transition"
        >
          {statusBusy ? "Updating..." : "Update Status"}
        </button>
      </form>

      <button
        type="button"
        disabled={bookingBusy}
        onClick={handleCourierBook}
        className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm rounded shadow-md shadow-emerald-600/25 transition"
      >
        {bookingBusy ? "Booking Courier..." : "Queue Courier Booking"}
      </button>
    </div>
  );
}
