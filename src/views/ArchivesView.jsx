import { useMemo } from "react";
import { Archive, CalendarDays } from "lucide-react";
import SegmentedProgressBar from "../components/SegmentedProgressBar";
import { MONTH_NAMES, STATUS_STYLES, countByStatus, parseDateKey } from "../lib/helpers";

const BADGE_LABELS = {
  Accomplished: "done",
  Pending: "pending",
  Cancelled: "cancelled",
  Postponed: "postponed",
};

export default function ArchivesView({ activities }) {
  // Group everything before the current month by "YYYY-MM", newest first.
  const groups = useMemo(() => {
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const map = {};
    for (const a of activities) {
      if (!a.target_date) continue;
      const d = parseDateKey(a.target_date);
      if (d >= startOfCurrentMonth) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      (map[key] ??= []).push(a);
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [activities]);

  if (groups.length === 0) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-700 bg-zinc-800/40 text-center">
        <Archive className="h-10 w-10 text-zinc-600" />
        <div>
          <p className="font-semibold text-zinc-300">No archived records yet</p>
          <p className="mt-1 text-sm text-zinc-500">
            Activities from previous months will automatically appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {groups.map(([key, items]) => {
        const [year, month] = key.split("-").map(Number);
        const counts = countByStatus(items);
        const pct = counts.total ? Math.round((counts.Accomplished / counts.total) * 100) : 0;

        return (
          <div
            key={key}
            className="rounded-xl border border-zinc-700/60 bg-zinc-800 p-5 transition-colors hover:border-zinc-600"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                  <CalendarDays className="h-5 w-5 text-orange-400" />
                </div>
                <div>
                  <h3 className="font-bold tracking-tight text-zinc-100">
                    {MONTH_NAMES[month - 1]} {year}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {counts.total} {counts.total === 1 ? "activity" : "activities"}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-orange-500/25 bg-orange-500/10 px-2.5 py-1 text-xs font-extrabold tabular-nums text-orange-400">
                {pct}%
              </span>
            </div>

            <div className="mt-4">
              <SegmentedProgressBar activities={items} heightClass="h-2.5" />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(BADGE_LABELS).map(([status, label]) =>
                counts[status] > 0 ? (
                  <span
                    key={status}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[status].badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_STYLES[status].dot}`} />
                    {counts[status]} {label}
                  </span>
                ) : null
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
