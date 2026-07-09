export const STATUSES = ["Pending", "Accomplished", "Cancelled", "Postponed"];

/**
 * Tailwind class maps per status. Full class strings are kept here (not built
 * dynamically) so the Tailwind compiler picks them up.
 */
export const STATUS_STYLES = {
  Pending: {
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    bar: "bg-amber-500",
    dot: "bg-amber-400",
    text: "text-amber-400",
  },
  Accomplished: {
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    bar: "bg-emerald-500",
    dot: "bg-emerald-400",
    text: "text-emerald-400",
  },
  Cancelled: {
    badge: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    bar: "bg-rose-500",
    dot: "bg-rose-400",
    text: "text-rose-400",
  },
  Postponed: {
    badge: "bg-sky-500/10 text-sky-400 border-sky-500/30",
    bar: "bg-sky-500",
    dot: "bg-sky-400",
    text: "text-sky-400",
  },
};

/**
 * Translate free-form Excel "Progress" values into system statuses.
 * "Not done yet" (and anything unrecognized) maps to "Pending".
 */
export function normalizeStatus(raw) {
  const v = String(raw ?? "").trim().toLowerCase();
  if (["accomplished", "done", "completed", "complete", "finished"].includes(v)) return "Accomplished";
  if (["cancelled", "canceled"].includes(v)) return "Cancelled";
  if (["postponed", "rescheduled", "moved", "deferred"].includes(v)) return "Postponed";
  return "Pending"; // covers "Not done yet", "pending", blanks, etc.
}

/** Count activities per status. Returns { total, Pending, Accomplished, Cancelled, Postponed }. */
export function countByStatus(activities) {
  const counts = { total: activities.length, Pending: 0, Accomplished: 0, Cancelled: 0, Postponed: 0 };
  for (const a of activities) {
    if (counts[a.status] !== undefined) counts[a.status] += 1;
  }
  return counts;
}

/* ---------------- Date utilities ----------------
   target_date arrives from Supabase as "YYYY-MM-DD". All parsing is done in
   local time to avoid UTC off-by-one-day shifts. */

export function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayKey() {
  return toDateKey(new Date());
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const MONTH_NAMES = MONTHS;
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function fmtDate(key) {
  if (!key) return "—";
  const d = parseDateKey(key);
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

export function fmtDateTime(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  if (isNaN(d)) return "—";
  return d.toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}

/** Compact relative time for the "Recently Updated" widget. */
export function timeAgo(ts) {
  if (!ts) return "";
  const diff = Date.now() - new Date(ts).getTime();
  if (isNaN(diff) || diff < 0) return "just now";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
