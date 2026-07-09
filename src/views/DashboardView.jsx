import { useMemo } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Ban,
  TrendingUp,
  FileUp,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import SegmentedProgressBar from "../components/SegmentedProgressBar";
import { countByStatus, fmtDate, todayKey } from "../lib/helpers";

function SummaryCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-xl border border-zinc-700/60 bg-zinc-800 p-5 transition-colors hover:border-zinc-600">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-zinc-100">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${accent.iconBg}`}>
          <Icon className={`h-[18px] w-[18px] ${accent.iconText}`} />
        </div>
      </div>
      <p className="mt-3 text-3xl font-extrabold tabular-nums tracking-tight text-orange-500">{value}</p>
    </div>
  );
}

function AgencyCard({ name, total, accomplished, pending, pct }) {
  return (
    <div className="flex flex-col rounded-xl border border-zinc-700/60 bg-zinc-800 p-5 transition-colors hover:border-zinc-600">
      <div className="flex items-start justify-between gap-3">
        <h3 className="truncate text-base font-bold text-zinc-100">{name}</h3>
        <span className="shrink-0 text-xs text-zinc-500">{total} total</span>
      </div>
      
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-extrabold tabular-nums tracking-tight text-orange-500">{pct}%</span>
        <span className="text-xs font-medium text-zinc-400">accomplished</span>
      </div>

      <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-zinc-700/40">
        <div className="bg-orange-500 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
          {accomplished} done
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
          {pending} pending
        </span>
      </div>
    </div>
  );
}

function WidgetShell({ title, actionText, onAction, children }) {
  return (
    <div className="rounded-xl bg-transparent">
      <div className="mb-4 flex items-center justify-between px-1">
        <h3 className="text-base font-bold text-zinc-100">{title}</h3>
        {actionText && (
          <button 
            onClick={onAction} 
            className="text-sm font-medium text-orange-400 transition-colors hover:text-orange-300"
          >
            {actionText} &rarr;
          </button>
        )}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function EmptyWidget({ message }) {
  return <p className="py-6 text-center text-sm text-zinc-500">{message}</p>;
}

export default function DashboardView({ activities, onNavigate }) {
  const counts = useMemo(() => countByStatus(activities), [activities]);
  const overallPct = counts.total ? Math.round((counts.Accomplished / counts.total) * 100) : 0;

  // Group activities by Responsible Office for the 3 Agency cards
  const officeStats = useMemo(() => {
    const stats = {};
    activities.forEach((a) => {
      const office = a.responsible_office || "Unassigned Office";
      if (!stats[office]) {
        stats[office] = { total: 0, accomplished: 0, pending: 0 };
      }
      stats[office].total++;
      if (a.status === "Accomplished") stats[office].accomplished++;
      if (a.status === "Pending") stats[office].pending++;
    });

    return Object.entries(stats)
      .map(([name, data]) => ({
        name,
        ...data,
        pct: data.total ? Math.round((data.accomplished / data.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total) // Sort by most activities
      .slice(0, 3); // Take top 3 for the UI
  }, [activities]);

  const upcomingPending = useMemo(() => {
    const today = todayKey();
    return activities
      .filter((a) => a.status === "Pending" && a.target_date && a.target_date.slice(0, 10) >= today)
      .sort((a, b) => a.target_date.localeCompare(b.target_date))
      .slice(0, 4);
  }, [activities]);

  const recentlyUpdated = useMemo(
    () =>
      [...activities]
        .filter((a) => a.updated_at)
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 4),
    [activities]
  );

  if (counts.total === 0) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-zinc-700 bg-zinc-800/40 text-center">
        <ClipboardList className="h-10 w-10 text-zinc-600" />
        <div>
          <p className="font-semibold text-zinc-300">No activities yet</p>
          <p className="mt-1 text-sm text-zinc-500">Import your activity list from Excel to get started.</p>
        </div>
        <button
          onClick={() => onNavigate("upload")}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-orange-900/30 transition-opacity hover:opacity-90"
        >
          <FileUp className="h-4 w-4" /> Upload Activities
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Summary cards (Top Row) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={ClipboardList}
          label="Total Activities"
          value={counts.total}
          accent={{ iconBg: "bg-orange-500/10", iconText: "text-orange-400" }}
        />
        <SummaryCard
          icon={Clock}
          label="Pending"
          value={counts.Pending}
          accent={{ iconBg: "bg-blue-500/10", iconText: "text-blue-400" }}
        />
        <SummaryCard
          icon={CheckCircle2}
          label="Accomplished"
          value={counts.Accomplished}
          accent={{ iconBg: "bg-emerald-500/10", iconText: "text-emerald-400" }}
        />
        <SummaryCard
          icon={Ban}
          label="Cancelled / Postponed"
          value={counts.Cancelled + counts.Postponed}
          accent={{ iconBg: "bg-rose-500/10", iconText: "text-rose-400" }}
        />
      </div>

      {/* 2. Overall progress (Full Width Row) */}
      <div className="rounded-xl border border-zinc-700/60 bg-zinc-800 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="h-4 w-4 text-orange-400" />
            <h3 className="text-sm font-bold text-zinc-100">Overall Progress</h3>
          </div>
          <p className="text-sm text-zinc-400">
            <span className="font-medium text-zinc-300">{overallPct}% accomplished</span>
          </p>
        </div>
        <SegmentedProgressBar activities={activities} showLegend heightClass="h-4" />
      </div>

      {/* 3. Agency Progress Cards (New Row) */}
      {officeStats.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {officeStats.map((stat) => (
            <AgencyCard key={stat.name} {...stat} />
          ))}
        </div>
      )}

      {/* 4. List Widgets (Bottom Row) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <WidgetShell 
          title="Upcoming Pending" 
          actionText="View all" 
          onAction={() => onNavigate("calendar")}
        >
          {upcomingPending.length === 0 ? (
            <EmptyWidget message="No upcoming pending activities." />
          ) : (
            upcomingPending.map((a) => (
              <div 
                key={a.id} 
                className="flex items-center justify-between gap-4 rounded-xl border border-zinc-700/40 bg-zinc-800/80 p-4 transition-colors hover:bg-zinc-700/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-zinc-100">{a.title}</p>
                  <p className="mt-1 truncate text-xs text-zinc-400">{fmtDate(a.target_date)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))
          )}
        </WidgetShell>

        <WidgetShell 
          title="Recently Updated" 
          actionText="View all" 
          onAction={() => onNavigate("archives")}
        >
          {recentlyUpdated.length === 0 ? (
            <EmptyWidget message="No recent updates." />
          ) : (
            recentlyUpdated.map((a) => (
              <div 
                key={a.id} 
                className="flex items-center justify-between gap-4 rounded-xl border border-zinc-700/40 bg-zinc-800/80 p-4 transition-colors hover:bg-zinc-700/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-zinc-100">{a.title}</p>
                  <p className="mt-1 truncate text-xs text-zinc-400">{fmtDate(a.target_date)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))
          )}
        </WidgetShell>
      </div>
    </div>
  );
}