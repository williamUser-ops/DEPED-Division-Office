# D.O. Activity Management System

A professional dark-themed activity management system for the DepEd Division Office.
Built with **React + Vite**, **Tailwind CSS v4**, **Lucide Icons**, **SheetJS (xlsx)**, and **Supabase**.

## Run it

```bash
npm install
npm run dev      # development server (http://localhost:5173)
npm run build    # production build into /dist
```

## Views

| View | What it does |
| --- | --- |
| **Dashboard** | Summary cards (Total / Pending / Accomplished / Cancelled+Postponed), segmented overall progress bar with "% accomplished" readout, Upcoming Pending and Recently Updated widgets. |
| **Calendar** | Month and Week views. The Week view always renders all 7 days — days with no activities show a "No Schedules" placeholder. |
| **Upload Activities** | Drag-and-drop Excel (.xlsx/.xls/.csv) import. Reads columns `Activities`, `Responsible Office`, `Target Date`, `Progress`. "Not done yet" is translated to `Pending` before saving. Shows a full preview with validation before anything is written to the database. |
| **Archives** | Records from previous months grouped by Month/Year, each with totals, a progress bar, and status breakdown badges. |

## Supabase

The client is configured in `src/lib/supabase.js`. Expected table:

```sql
create table activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  responsible_office text,
  target_date date,
  status text default 'Pending',   -- Pending | Accomplished | Cancelled | Postponed
  remarks text,
  updated_at timestamptz default now()
);
```

> Note: the anon key is public by design, but make sure Row Level Security policies
> on the `activities` table only allow the operations you intend (select/insert).
