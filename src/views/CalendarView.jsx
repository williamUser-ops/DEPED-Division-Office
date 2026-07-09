import { supabase } from "../lib/supabase"; 
import { useMemo, useState, useEffect } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  CalendarX2, 
  Building, 
  Megaphone, 
  Trash2, 
  Download, 
  Plus, 
  Edit3, 
  Check, 
  X 
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import {
  MONTH_NAMES,
  WEEKDAYS_SHORT,
  STATUS_STYLES,
  toDateKey,
  todayKey,
} from "../lib/helpers";

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function startOfWeek(date) {
  return addDays(date, -date.getDay()); 
}

export default function CalendarView({ activities: initialActivities }) {
  const [mode, setMode] = useState("month");
  const [cursor, setCursor] = useState(() => new Date());
  const today = todayKey();

  // --- New Features State ---
  const [activities, setActivities] = useState(initialActivities);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  
  // Announcements State
  const [announcements, setAnnouncements] = useState([]);
  const [newAnnouncement, setNewAnnouncement] = useState("");

  // Fetch announcements on mount
  useEffect(() => {
    async function fetchAnnouncements() {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false }); // Show newest first
      
      if (!error && data) {
        setAnnouncements(data);
      } else if (error) {
        console.error("Error fetching announcements:", error.message);
      }
    }
    
    fetchAnnouncements();
  }, []);

  const byDate = useMemo(() => {
    const map = {};
    for (const a of activities) {
      if (!a.target_date) continue;
      const key = a.target_date.slice(0, 10);
      (map[key] ??= []).push(a);
    }
    return map;
  }, [activities]);

  /* ---------- Navigation ---------- */
  function move(step) {
    setCursor((c) => {
      if (mode === "month") return new Date(c.getFullYear(), c.getMonth() + step, 1);
      return addDays(c, step * 7);
    });
  }

  const weekStart = startOfWeek(cursor);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const headerLabel =
    mode === "month"
      ? `${MONTH_NAMES[cursor.getMonth()]} ${cursor.getFullYear()}`
      : (() => {
          const end = weekDays[6];
          const sameMonth = weekStart.getMonth() === end.getMonth();
          const startLabel = `${MONTH_NAMES[weekStart.getMonth()].slice(0, 3)} ${weekStart.getDate()}`;
          const endLabel = sameMonth
            ? `${end.getDate()}`
            : `${MONTH_NAMES[end.getMonth()].slice(0, 3)} ${end.getDate()}`;
          return `${startLabel} – ${endLabel}, ${end.getFullYear()}`;
        })();

  /* ---------- Feature Handlers ---------- */
  const handleAddAnnouncement = async () => {
  if (!newAnnouncement.trim()) return;
  
  // This sends the data to your Supabase "announcements" table
  const { data, error } = await supabase
    .from("announcements")
    .insert([{ content: newAnnouncement }])
    .select(); // .select() ensures we get the new ID back for the UI

  if (error) {
    console.error("Backend Error:", error.message);
    alert("Could not add announcement: " + error.message);
  } else if (data) {
    setAnnouncements((prev) => [data[0], ...prev]);
    setNewAnnouncement("");
  }
};

  const handleRemoveAnnouncement = async (id) => {
    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id);

    if (!error) {
      // Remove it from local state if the database deletion was successful
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } else {
      console.error("Error deleting announcement:", error.message);
    }
  };

  const handleDownloadSlideshow = () => {
    // Mock functionality for the requested video output
    alert("Generating Slideshow...\n\n- 30 seconds of Month View Interface\n- 30 seconds of Week View Interface\n\nDownload will begin shortly.");
  };

  const updateActivityStatus = (id, newStatus) => {
    setActivities(activities.map(a => a.id === id ? { ...a, status: newStatus } : a));
    if (selectedActivity?.id === id) {
      setSelectedActivity({ ...selectedActivity, status: newStatus });
    }
  };

  const monthCells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const gridStart = startOfWeek(first);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [cursor]);

  return (
    <div className="space-y-4 relative">
      {/* Action Toolbar (Update, Add, Download) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-800 p-4 border border-zinc-700/60">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsUpdating(!isUpdating)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              isUpdating 
                ? "bg-green-600/20 text-green-400 border border-green-500/50 hover:bg-green-600/30" 
                : "bg-zinc-700/50 text-zinc-200 border border-zinc-600 hover:bg-zinc-700"
            }`}
          >
            {isUpdating ? <Check className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
            {isUpdating ? "Done" : "Update"}
          </button>
          
          <button className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-sm font-bold text-zinc-950 shadow hover:opacity-90 transition-opacity">
            <Plus className="h-4 w-4" />
            Add Activity
          </button>
        </div>

        <button 
          onClick={handleDownloadSlideshow}
          className="flex items-center gap-2 rounded-lg border border-zinc-600 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100"
        >
          <Download className="h-4 w-4" />
          Download Slideshow
        </button>
      </div>

      {/* Calendar Navigation & Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => move(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => move(1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCursor(new Date())}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            Today
          </button>
          <h2 className="ml-2 text-base font-bold tracking-tight text-zinc-100">{headerLabel}</h2>
        </div>

        <div className="flex rounded-lg border border-zinc-700 bg-zinc-800 p-1">
          {["month", "week"].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-md px-4 py-1.5 text-xs font-bold capitalize transition-colors ${
                mode === m
                  ? "bg-zinc-700 text-zinc-100 shadow"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* ================= CALENDAR VIEWS ================= */}
      {mode === "month" ? (
        <div className="overflow-hidden rounded-xl border border-zinc-700/60 bg-zinc-800">
          <div className="grid grid-cols-7 border-b border-zinc-700/60 bg-zinc-800/80">
            {WEEKDAYS_SHORT.map((d) => (
              <div key={d} className="px-2 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthCells.map((day) => {
              const key = toDateKey(day);
              const inMonth = day.getMonth() === cursor.getMonth();
              const isToday = key === today;
              const items = byDate[key] ?? [];
              return (
                <div
                  key={key}
                  className={`min-h-24 border-b border-r border-zinc-700/40 p-1.5 [&:nth-child(7n)]:border-r-0 ${
                    inMonth ? "" : "bg-zinc-900/40"
                  }`}
                >
                  <span className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday ? "bg-orange-500 font-extrabold text-zinc-950" : inMonth ? "text-zinc-300" : "text-zinc-600"
                    }`}
                  >
                    {day.getDate()}
                  </span>
                  <div className="space-y-1 cursor-pointer">
                    {items.slice(0, 3).map((a) => (
                      <div
                        key={a.id}
                        onClick={() => setSelectedActivity(a)}
                        className={`flex items-center gap-1.5 truncate rounded bg-zinc-700/40 px-1.5 py-0.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-600/50 ${isUpdating ? "ring-1 ring-orange-500/50" : ""}`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${(STATUS_STYLES[a.status] ?? STATUS_STYLES.Pending).dot}`} />
                        <span className="truncate">{a.title}</span>
                      </div>
                    ))}
                    {items.length > 3 && (
                      <p className="px-1.5 text-[10px] font-semibold text-orange-400">+{items.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-7">
          {weekDays.map((day) => {
            const key = toDateKey(day);
            const isToday = key === today;
            const items = byDate[key] ?? [];
            return (
              <div key={key} className={`flex min-h-56 flex-col rounded-xl border bg-zinc-800 ${isToday ? "border-orange-500/50 ring-1 ring-orange-500/30" : "border-zinc-700/60"}`}>
                <div className="border-b border-zinc-700/60 px-3 py-2.5 text-center">
                  <p className={`text-[10px] font-bold uppercase tracking-widest ${isToday ? "text-orange-400" : "text-zinc-500"}`}>{WEEKDAYS_SHORT[day.getDay()]}</p>
                  <p className={`text-xl font-extrabold tabular-nums ${isToday ? "text-orange-400" : "text-zinc-200"}`}>{day.getDate()}</p>
                </div>

                {items.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
                    <CalendarX2 className="h-5 w-5 text-zinc-600" />
                    <p className="text-xs font-medium text-zinc-500">No Schedules</p>
                  </div>
                ) : (
                  <div className="flex-1 space-y-2 overflow-y-auto p-2 cursor-pointer">
                    {items.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => setSelectedActivity(a)}
                        className={`rounded-lg border border-zinc-700/60 bg-zinc-900/60 p-2.5 transition-colors hover:border-zinc-600 ${isUpdating ? "ring-1 ring-orange-500" : ""}`}
                      >
                        <p className="text-xs font-semibold leading-snug text-zinc-100">{a.title}</p>
                        {a.responsible_office && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
                            <Building className="h-3 w-3 shrink-0" />
                            <span className="truncate">{a.responsible_office}</span>
                          </p>
                        )}
                        <StatusBadge status={a.status} className="mt-2" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ================= ANNOUNCEMENTS SECTION ================= */}
      <div className="mt-6 rounded-xl border border-zinc-700/60 bg-zinc-800 p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-zinc-100">
          <Megaphone className="h-4 w-4 text-orange-500" />
          Announcements
        </h3>
        <ul className="mb-4 space-y-3">
          {announcements.map((announcement) => (
            <li key={announcement.id} className="flex items-start justify-between gap-4 rounded-lg bg-zinc-900/50 p-3 text-sm text-zinc-300">
              <div className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                <p className="leading-relaxed">{announcement.content}</p>
              </div>
              <button 
                onClick={() => handleRemoveAnnouncement(announcement.id)}
                className="text-zinc-500 hover:text-red-400 transition-colors"
                aria-label="Delete announcement"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
          {announcements.length === 0 && (
            <p className="text-sm text-zinc-500 italic">No announcements to display.</p>
          )}
        </ul>
        <div className="flex gap-2 pt-2 border-t border-zinc-700/50">
          <input
            type="text"
            value={newAnnouncement}
            onChange={(e) => setNewAnnouncement(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddAnnouncement()}
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            placeholder="Write an announcement..."
          />
          <button 
            onClick={handleAddAnnouncement}
            className="rounded-lg bg-orange-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-500"
          >
            Add
          </button>
        </div>
      </div>

      {/* ================= ACTIVITY RATIONALE MODAL ================= */}
      {selectedActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-zinc-700/80 bg-zinc-800 p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <h3 className="text-lg font-bold text-zinc-100">{selectedActivity.title}</h3>
              <button 
                onClick={() => setSelectedActivity(null)}
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Status</p>
                {isUpdating ? (
                  <select 
                    value={selectedActivity.status}
                    onChange={(e) => updateActivityStatus(selectedActivity.id, e.target.value)}
                    className="w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Accomplished">Accomplished</option>
                    <option value="Postponed">Postponed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                ) : (
                  <StatusBadge status={selectedActivity.status} />
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Target Date</p>
                <p className="text-sm text-zinc-300">{selectedActivity.target_date || "Not specified"}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Rationale / Details</p>
                {isUpdating ? (
                  <textarea 
                    className="w-full min-h-[100px] rounded border border-zinc-700 bg-zinc-900 p-2 text-sm text-zinc-100 focus:border-orange-500 focus:outline-none"
                    defaultValue={selectedActivity.rationale || "Rationale will be displayed here based on the activity scope and goals."}
                  />
                ) : (
                  <div className="rounded bg-zinc-900/50 p-3 text-sm text-zinc-300 leading-relaxed">
                    {selectedActivity.rationale || "Rationale will be displayed here based on the activity scope and goals."}
                  </div>
                )}
              </div>
            </div>

            {isUpdating && (
              <div className="mt-6 flex justify-end">
                <button 
                  onClick={() => setSelectedActivity(null)}
                  className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-500"
                >
                  Save Changes
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}