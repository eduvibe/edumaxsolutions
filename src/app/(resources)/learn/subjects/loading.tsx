export default function LoadingSubjects() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8" role="status" aria-label="Loading subjects">
      <div className="h-20 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
      <div className="mt-8 h-9 w-48 animate-pulse rounded bg-black/5 dark:bg-white/10" />
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-black/5 dark:bg-white/10" />)}
      </div>
      <span className="sr-only">Loading subjects</span>
    </div>
  );
}
