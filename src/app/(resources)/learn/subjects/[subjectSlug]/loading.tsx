export default function LoadingSubject() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8" role="status" aria-label="Loading topics">
      <div className="h-10 w-64 animate-pulse rounded bg-black/5 dark:bg-white/10" />
      <div className="mt-8 h-8 w-40 animate-pulse rounded bg-black/5 dark:bg-white/10" />
      <div className="mt-4 h-64 animate-pulse rounded-xl bg-black/5 dark:bg-white/10" />
      <span className="sr-only">Loading topics</span>
    </div>
  );
}
