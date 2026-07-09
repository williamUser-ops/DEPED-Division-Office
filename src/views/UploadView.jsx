import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  LoaderCircle,
  Trash2,
  Database,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import { normalizeStatus, toDateKey, fmtDate } from "../lib/helpers";

/** Convert an Excel cell value to "YYYY-MM-DD". */
function toTargetDate(value) {
  if (value instanceof Date && !isNaN(value)) return toDateKey(value);
  if (typeof value === "number" && isFinite(value)) {
    const d = new Date(Math.round((value - 25569) * 86400 * 1000));
    if (!isNaN(d)) return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  }
  const str = String(value ?? "").trim();
  if (!str) return null;
  const parsed = new Date(str);
  return isNaN(parsed) ? null : toDateKey(parsed);
}

export default function UploadView({ onUploaded }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState(null);
  const [rows, setRows] = useState([]);
  const [parseError, setParseError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  const validRows = rows.filter((r) => r.valid);

  function reset() {
    setFileName(null);
    setRows([]);
    setParseError(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function parseFile(file) {
    reset();
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setParseError("Unsupported file type. Please upload an .xlsx, .xls, or .csv file.");
      return;
    }
    setFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { header: "A", defval: "" });

      if (!json.length) {
        setParseError("The file appears to be empty.");
        return;
      }

      const parsed = json.map((raw, i) => {
        const title = String(raw["G"] ?? "").trim();
        const office = String(raw["H"] ?? "").trim();
        const targetDate = toTargetDate(raw["K"]);
        const progress = String(raw["AC"] ?? "").trim();
        
        return validateAndFormatRow({
          rowNum: i + 1,
          title,
          responsible_office: office,
          target_date: targetDate,
          rawProgress: progress,
        });
      });

      const meaningfulRows = parsed.filter(r => r.problem !== 'Empty or Header Row');
      setRows(meaningfulRows);
      
      if (!meaningfulRows.some((r) => r.valid)) {
        setParseError(
          'No valid activities found. Ensure your data is in Columns G, H, K, and AC.'
        );
      }
    } catch (err) {
      setParseError("Failed to read the file: " + err.message);
    }
  }

  // --- NEW: Centralized validation logic so we can reuse it on inline edits ---
  function validateAndFormatRow(rowData) {
    const status = normalizeStatus(rowData.rawProgress);
    let problem = null;
    
    if (!rowData.title && !rowData.rawProgress) {
        problem = 'Empty or Header Row';
    } else if (!rowData.title) {
        problem = 'Missing Activity';
    } else if (!rowData.target_date) {
        problem = 'Missing Target Date';
    }

    return {
      ...rowData,
      status,
      valid: !problem,
      problem,
    };
  }

  // --- NEW: Inline Edit Handler ---
  function handleRowChange(index, field, value) {
    setRows((prev) => {
      const updatedRows = [...prev];
      const editedRow = { ...updatedRows[index], [field]: value };
      
      // Re-run validation so the UI instantly updates (e.g., error badge disappears if fixed)
      updatedRows[index] = validateAndFormatRow(editedRow);
      return updatedRows;
    });
  }

  // --- NEW: Row Delete Handler ---
  function handleDeleteRow(index) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  async function saveToDatabase() {
    if (!validRows.length || saving) return;
    setSaving(true);
    setResult(null);

    const payload = validRows.map((r) => ({
      title: r.title,
      responsible_office: r.responsible_office || null,
      target_date: r.target_date,
      status: r.status || "Pending",
      updated_at: new Date().toISOString(),
    }));

    console.log("🚀 SENDING PAYLOAD TO SUPABASE:", payload);

    try {
      for (let i = 0; i < payload.length; i += 500) {
        const { error } = await supabase.from("activities").insert(payload.slice(i, i + 500));
        if (error){
          console.error("Supabase Rejected It Bruh:", error);
         throw new Error(error?.message || "An unknown database error occurred."); 
        }
      }
      setResult({ ok: true, message: `${payload.length} activities saved to the database.` });
      setRows([]);
      setFileName(null);
      onUploaded?.();
    } catch (err) {
      setResult({ ok: false, message: "Upload failed: " + err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Drop zone (Unchanged) */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); parseFile(e.dataTransfer.files?.[0]); }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-all duration-200 ${
          dragOver ? "border-orange-500 bg-orange-500/10 scale-[1.01]" : "border-zinc-700 bg-zinc-800/50 hover:border-zinc-500 hover:bg-zinc-800"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => parseFile(e.target.files?.[0])}
        />
        <div className={`flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${dragOver ? "bg-orange-500/20" : "bg-zinc-700/50"}`}>
          <UploadCloud className={`h-8 w-8 ${dragOver ? "text-orange-400" : "text-zinc-400"}`} />
        </div>
        <div>
          <p className="font-bold text-zinc-100">{dragOver ? "Drop the file here" : "Drag & drop your Excel file"}</p>
          <p className="mt-1 text-sm text-zinc-500">or <span className="font-semibold text-orange-400">browse files</span> — .xlsx, .xls, or .csv</p>
        </div>
      </div>

      {parseError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{parseError}</p>
        </div>
      )}

      {result && (
        <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${result.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>
          {result.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <p>{result.message}</p>
        </div>
      )}

      {/* Preview Table */}
      {rows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-zinc-700/60 bg-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-700/60 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-zinc-100">{fileName}</h3>
              <span className="rounded-full bg-zinc-700/60 px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
                {validRows.length} valid out of {rows.length} rows
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100"
              >
                <Trash2 className="h-3.5 w-3.5" /> Discard All
              </button>
              <button
                onClick={saveToDatabase}
                disabled={saving || !validRows.length}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-orange-900/30 transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {saving ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
                {saving ? "Saving…" : `Save ${validRows.length} to Database`}
              </button>
            </div>
          </div>

          <div className="max-h-[500px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-zinc-800 shadow-sm">
                <tr className="border-b border-zinc-700/60 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3 w-[30%]">Activity (Col G)</th>
                  <th className="px-4 py-3 w-[20%]">Office (Col H)</th>
                  <th className="px-4 py-3 w-[15%]">Date (Col K)</th>
                  <th className="px-4 py-3 w-[15%]">Progress (Col AC)</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-700/40">
                {rows.map((r, index) => (
                  <tr key={index} className={`group transition-colors hover:bg-zinc-700/20 ${r.valid ? "" : "bg-rose-500/5"}`}>
                    <td className="px-4 py-2.5 text-xs tabular-nums text-zinc-500">{r.rowNum}</td>
                    
                    {/* Editable Title */}
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={r.title}
                        onChange={(e) => handleRowChange(index, "title", e.target.value)}
                        placeholder="Activity name..."
                        className="w-full rounded bg-transparent px-2 py-1.5 font-medium text-zinc-200 outline-none transition-all placeholder:text-zinc-600 focus:bg-zinc-900/80 focus:ring-1 focus:ring-orange-500"
                      />
                    </td>

                    {/* Editable Office */}
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={r.responsible_office}
                        onChange={(e) => handleRowChange(index, "responsible_office", e.target.value)}
                        placeholder="Office..."
                        className="w-full rounded bg-transparent px-2 py-1.5 text-zinc-400 outline-none transition-all placeholder:text-zinc-600 focus:bg-zinc-900/80 focus:ring-1 focus:ring-orange-500 focus:text-zinc-200"
                      />
                    </td>

                    {/* Editable Date */}
                    <td className="px-2 py-1.5">
                      <input
                        type="date"
                        value={r.target_date || ""}
                        onChange={(e) => handleRowChange(index, "target_date", e.target.value)}
                        className="w-full rounded bg-transparent px-2 py-1.5 text-zinc-400 outline-none transition-all focus:bg-zinc-900/80 focus:ring-1 focus:ring-orange-500 focus:text-zinc-200 [color-scheme:dark]"
                      />
                    </td>

                    {/* Editable Progress */}
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={r.rawProgress}
                        onChange={(e) => handleRowChange(index, "rawProgress", e.target.value)}
                        placeholder="Status..."
                        className="w-full rounded bg-transparent px-2 py-1.5 text-zinc-400 outline-none transition-all placeholder:text-zinc-600 focus:bg-zinc-900/80 focus:ring-1 focus:ring-orange-500 focus:text-zinc-200"
                      />
                    </td>

                    {/* Validation Status */}
                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                      {r.valid ? (
                        <StatusBadge status={r.status} />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400">
                          <AlertTriangle className="h-3 w-3" /> {r.problem}
                        </span>
                      )}
                    </td>

                    {/* Delete Action */}
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => handleDeleteRow(index)}
                        title="Remove row"
                        className="inline-flex rounded p-1.5 text-zinc-500 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}