import Link from "next/link";
import type { SchemeWeekSummary } from "@/lib/platform/types";

type SchemeWeekGroup = {
  level: string;
  label: string;
  weeks: SchemeWeekSummary[];
  total: number;
};

export function SchemeWeekList({ groups }: { groups: SchemeWeekGroup[] }) {
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <section key={group.level} className="space-y-3">
          {groups.length > 1 ? <h3 className="text-lg font-bold text-black dark:text-white">{group.label}</h3> : null}
          <ol className="overflow-hidden rounded-2xl border border-black/10 bg-white/70 dark:border-white/10 dark:bg-white/5">
            {group.weeks.map((week) => (
              <li key={week.id} className="border-b border-black/10 last:border-0 dark:border-white/10">
                <Link
                  href={`/learn/scheme/${encodeURIComponent(week.id)}`}
                  prefetch={false}
                  className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-black/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black dark:hover:bg-white/[0.06] dark:focus-visible:ring-white"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7eefc] text-sm font-extrabold text-black dark:bg-white/10 dark:text-white">
                    {week.weekNumber ?? week.sequenceNumber}
                  </span>
                  <span className="min-w-0 flex-1 font-semibold text-black dark:text-white">
                    {week.topic.trim() || `Week ${week.sequenceNumber}`}
                  </span>
                  <span className="hidden text-sm text-black/55 dark:text-white/55 sm:inline">Week {week.weekNumber ?? week.sequenceNumber}</span>
                  <span aria-hidden="true" className="text-black/50 dark:text-white/50">→</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
