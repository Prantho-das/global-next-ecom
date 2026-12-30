import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GuestConvertForm } from "@/components/store/guest-convert-form";
import {
  ArrowRight,
  Check,
  MapPin,
  Package,
  Phone,
  Truck,
} from "@/components/store/icons";
import { formatBdt } from "@/lib/money";
import { getOrderSuccessSummary } from "@/modules/sales/queries";

export const metadata: Metadata = {
  title: "অর্ডার নিশ্চিত হয়েছে | BASA World",
};

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const data = await getOrderSuccessSummary(decodeURIComponent(number));
  if (data === null) {
    notFound();
  }

  const { order, items } = data;
  const discountAmount = Math.max(
    0,
    order.subtotal + order.shippingFee - order.total,
  );
  const addr = order.shippingAddress;
  const addressParts = [addr?.line, addr?.thana, addr?.district, addr?.division]
    .filter((v): v is string => Boolean(v && v.trim()));
  const orderDate = new Date(order.createdAt).toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="py-5 sm:py-8 lg:py-10 font-sans max-w-4xl mx-auto space-y-5 sm:space-y-6">
      <div className="bg-gradient-to-br from-[#EBF7EF] via-[#F4FAF6] to-white border border-[#5F9118]/25 rounded-lg p-5 sm:p-8 text-center shadow-xs">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#5F9118] text-white flex items-center justify-center mx-auto mb-3.5 shadow-md shadow-[#5F9118]/25 ring-4 ring-[#5F9118]/15">
          <Check className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.75]" />
        </div>

        <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-[#0F2920] tracking-tight">
          আপনার অর্ডার সফলভাবে গৃহীত হয়েছে!
        </h1>

        <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#5F9118]/25 shadow-2xs">
          <span className="text-xs text-slate-500">অর্ডার নম্বর:</span>
          <span className="text-xs sm:text-sm font-bold font-mono text-[#5F9118]">
            {order.number}
          </span>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-600">
          <span>পেমেন্ট: ক্যাশ অন ডেলিভারি (COD)</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span>সম্ভাব্য ডেলিভারি: ২-৩ কার্যদিবস</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span>তারিখ: {orderDate}</span>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
          <Link
            href={`/track?phone=${encodeURIComponent(order.customerPhone)}&order=${encodeURIComponent(order.number)}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#5F9118] hover:bg-[#487D12] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Truck className="w-4 h-4" />
            <span>অর্ডার লাইভ ট্র্যাক করুন</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-[#5F9118]/40 text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>আরও শপিং করুন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200/80 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[#5F9118]" />
              <h2 className="text-base sm:text-lg font-semibold text-slate-800">
                অর্ডারের বিবরণ
              </h2>
            </div>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {items.length} টি পণ্য
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <div
                key={item.id}
                className="py-3 flex justify-between items-start gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 leading-snug">
                    {item.nameSnapshot}
                  </p>
                  <p className="text-slate-400 text-xs font-mono mt-0.5">
                    {item.skuSnapshot} × {item.qty}
                  </p>
                </div>
                <span className="font-bold text-[#0F3F0D] shrink-0">
                  {formatBdt(item.priceSnapshot * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between text-slate-600">
              <span>সাবটোটাল</span>
              <span className="font-medium text-slate-800">
                {formatBdt(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>ডেলিভারি চার্জ</span>
              <span className="font-medium text-slate-800">
                {order.shippingFee === 0 ? "ফ্রি" : formatBdt(order.shippingFee)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#5F9118]">
                <span>ডিসকাউন্ট</span>
                <span className="font-medium">-{formatBdt(discountAmount)}</span>
              </div>
            )}
            <div className="pt-2.5 border-t border-slate-100 flex justify-between items-center text-sm sm:text-base font-semibold text-slate-800">
              <span>সর্বমোট প্রদেয়</span>
              <span className="text-[#5F9118] text-lg sm:text-xl font-bold">
                {formatBdt(order.total)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-lg border border-slate-200/80 p-4 sm:p-6 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <MapPin className="w-4 h-4 text-[#5F9118]" />
              <h2 className="text-base sm:text-lg font-semibold text-slate-800">
                ডেলিভারি তথ্য
              </h2>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div>
                <p className="text-slate-400 text-xs">গ্রাহকের নাম</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {addr?.name || order.customerName}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">মোবাইল নম্বর</p>
                <p className="font-medium text-slate-700 flex items-center gap-1.5 mt-0.5 font-mono">
                  <Phone className="w-3.5 h-3.5 text-[#5F9118]" />
                  <span>{addr?.phone || order.customerPhone}</span>
                </p>
              </div>
              {addressParts.length > 0 && (
                <div>
                  <p className="text-slate-400 text-xs">ডেলিভারি ঠিকানা</p>
                  <p className="text-slate-700 mt-0.5 leading-relaxed">
                    {addressParts.join(", ")}
                  </p>
                </div>
              )}
            </div>
          </div>

          {order.isGuest && (
            <GuestConvertForm
              orderNumber={order.number}
              phone={order.customerPhone}
            />
          )}
        </div>
      </div>
    </div>
  );
}
