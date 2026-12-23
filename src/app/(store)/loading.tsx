export default function StoreLoading() {
  return (
    <div className="py-6 font-sans space-y-6 animate-pulse">
      <div className="h-7 w-64 bg-slate-200 rounded" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-default border border-slate-200/80 p-4 space-y-3"
          >
            <div className="h-48 bg-slate-100 rounded-default" />
            <div className="h-4 w-3/4 bg-slate-200 rounded" />
            <div className="h-3 w-1/2 bg-slate-100 rounded" />
            <div className="h-9 w-full bg-slate-200 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
