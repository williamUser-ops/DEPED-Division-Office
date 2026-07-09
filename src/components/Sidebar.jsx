import { LayoutDashboard, CalendarDays, FileUp, Archive, Building2 } from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "upload", label: "Upload Activities", icon: FileUp },
  { id: "archives", label: "Archives", icon: Archive },
];

export default function Sidebar({ view, onNavigate }) {
  return (
    <aside className="flex w-16 shrink-0 flex-col border-r border-zinc-800 bg-zinc-900 md:w-64">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-zinc-800 px-3 py-5 md:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-orange-900/40">
          <Building2 className="h-5 w-5 text-zinc-950" strokeWidth={2.25} />
        </div>
        <div className="hidden md:block">
          <p className="text-sm font-bold leading-tight text-zinc-100">
            D.O. Activity
            <br />
            Management System
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-4 md:px-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              title={label}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                active
                  ? "border border-orange-500/25 bg-orange-500/10 text-orange-400"
                  : "border border-transparent text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.25 : 2} />
              <span className="hidden truncate md:inline">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="hidden border-t border-zinc-800 px-5 py-4 md:block">
        <p className="text-[11px] font-medium text-zinc-500">DepEd Division Office</p>
        <p className="text-[11px] text-zinc-600">Activity tracking &amp; reporting</p>
      </div>
    </aside>
  );
}
