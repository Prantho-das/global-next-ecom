export default function ProductDetailLoading() {
  return (
    <div className="py-6 font-sans space-y-8 animate-pulse">
      <div className="h-4 w-48 bg-slate-200 rounded" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6">
            <div className="rounded-xl bg-slate-100 h-[360px] w-full" />
          </div>
          <div className="flex gap-2">
            <div className="w-16 h-16 rounded-lg bg-slate-200" />
            <div className="w-16 h-16 rounded-lg bg-slate-200" />
            <div className="w-16 h-16 rounded-lg bg-slate-200" />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="h-5 w-24 bg-slate-200 rounded-full" />
            <div className="h-7 w-3/4 bg-slate-200 rounded" />
            <div className="h-8 w-40 bg-slate-200 rounded" />
            <div className="h-10 w-full bg-slate-100 rounded-xl" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="h-11 bg-slate-200 rounded-xl" />
              <div className="h-11 bg-slate-200 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
