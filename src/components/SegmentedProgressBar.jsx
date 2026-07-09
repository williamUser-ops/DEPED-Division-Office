import { STATUSES, STATUS_STYLES, countByStatus } from "../lib/helpers";

/**
 * Horizontal bar split into colored segments proportional to each status.
 * Pass `showLegend` for the dashboard variant with per-status labels.
 */
export default function SegmentedProgressBar({ activities, showLegend = false, heightClass = "h-3" }) {
  const counts = countByStatus(activities);
  const total = counts.total || 1;

  return (
    <div>
      <div className={`flex w-full overflow-hidden rounded-full bg-zinc-700/40 ${heightClass}`}>
        {STATUSES.map((s) =>
          counts[s] > 0 ? (
            <div
              key={s}
              className={`${STATUS_STYLES[s].bar} transition-all duration-500`}
              style={{ width: `${(counts[s] / total) * 100}%` }}
              title={`${s}: ${counts[s]}`}
            />
          ) : null
        )}
      </div>

      {showLegend && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {STATUSES.map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[s].dot}`} />
              {s}
              <span className="font-semibold text-zinc-200">{counts[s]}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
