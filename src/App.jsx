import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, LoaderCircle, RefreshCw } from "lucide-react";
import { supabase } from "./lib/supabase";
import Sidebar from "./components/Sidebar";
import DashboardView from "./views/DashboardView";
import CalendarView from "./views/CalendarView";
import UploadView from "./views/UploadView";
import ArchivesView from "./views/ArchivesView";

const VIEW_META = {
  dashboard: { title: "Dashboard", subtitle: "Overview of all division activities" },
  calendar: { title: "Calendar", subtitle: "Monthly and weekly schedule of activities" },
  upload: { title: "Upload Activities", subtitle: "Import activities from an Excel file" },
  archives: { title: "Archives", subtitle: "Historical records grouped by month and year" },
};

export default function App() {
  const [view, setView] = useState("calendar"); // default to calendar to see features
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("activities")
      .select("*")
      .order("target_date", { ascending: true });
    if (err) setError(err.message);
    else setActivities(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const meta = VIEW_META[view];

  return (
    <div className="flex h-screen bg-zinc-900 text-zinc-100 antialiased">
      <Sidebar view={view} onNavigate={setView} />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-900/80 px-6 py-4 backdrop-blur md:px-8">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-100">{meta.title}</h1>
            <p className="text-xs text-zinc-500">{meta.subtitle}</p>
          </div>
          {/* Refresh button remains as the global data reload */}
          <button
            onClick={fetchActivities}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh Data</span>
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 md:px-8">
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Could not load data from Supabase</p>
                <p className="text-rose-300/80">{error}</p>
              </div>
            </div>
          )}

          {loading && activities.length === 0 && !error ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-zinc-500">
              <LoaderCircle className="h-7 w-7 animate-spin text-orange-500" />
              <p className="text-sm">Loading activities…</p>
            </div>
          ) : (
            <>
              {view === "dashboard" && <DashboardView activities={activities} onNavigate={setView} />}
              {view === "calendar" && <CalendarView activities={activities} />}
              {view === "upload" && <UploadView onUploaded={fetchActivities} />}
              {view === "archives" && <ArchivesView activities={activities} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}