"use client";

/** Mahalle akışı / bildirim listesi yüklenirken gösterilen iskelet kartlar. */
export default function AkisSkeleton({ adet = 3 }: { adet?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="İçerikler yükleniyor">
      {Array.from({ length: adet }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse overflow-hidden rounded-2xl border border-stone-200/80 bg-white/80 p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.04)] dark:border-white/10 dark:bg-[#16221C]/80"
        >
          <div className="aspect-[16/10] w-full rounded-xl bg-stone-200/80 dark:bg-white/10" />
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="h-5 w-28 rounded-full bg-stone-200/80 dark:bg-white/10" />
            <div className="h-3.5 w-16 rounded bg-stone-200/80 dark:bg-white/10" />
          </div>
          <div className="mt-2.5 h-4 w-3/4 rounded bg-stone-200/80 dark:bg-white/10" />
          <div className="mt-1.5 h-3.5 w-full rounded bg-stone-200/70 dark:bg-white/10" />
          <div className="mt-1 h-3.5 w-2/3 rounded bg-stone-200/70 dark:bg-white/10" />
          <div className="mt-3 flex items-center gap-2">
            <div className="h-10 flex-1 rounded-full bg-stone-200/80 dark:bg-white/10" />
            <div className="h-10 w-10 shrink-0 rounded-full bg-stone-200/80 dark:bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
