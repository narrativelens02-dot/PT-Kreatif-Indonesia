"use client";
"use client";
import { useCallback, useEffect, useState } from "react";

interface ReportUser  { id:number; name:string; email:string; role:string }
interface KpiScore    { weekYear:string; finalScore:number; rawScore:number; bonus:number; user:{ id:number; name:string } }
interface Submission  { id:number; weekYear:string; content:string; employee:{ id:number; name:string }; task:{ id:number; title:string; status:string }; review:{ status:string; qualityScore:number; timelinessScore:number; completenessScore:number; collaborationScore:number; initiativeScore:number } | null }
interface Finalization { weekYear:string; notes:string; finalizer:{ id:number; name:string }; createdAt:string }

const REVIEW_BADGE: Record<string,string> = {
  PENDING:  "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REVISION: "bg-red-100 text-red-700",
};

export default function ReportsPage() {
  const [role, setRole]                 = useState<string | null>(null);
  const [users, setUsers]               = useState<ReportUser[]>([]);
  const [kpiScores, setKpiScores]       = useState<KpiScore[]>([]);
  const [submissions, setSubmissions]   = useState<Submission[]>([]);
  const [finalizations, setFinalizations] = useState<Finalization[]>([]);
  const [weekFilter, setWeekFilter]     = useState("");
  const [error, setError]               = useState<string | null>(null);
  const [tab, setTab]                   = useState<"kpi"|"submissions"|"finalization">("kpi");

  const load = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) return;
    const me = (await meRes.json()).user;
    setRole(me.role);
    if (!["ADMIN","MANAGER","HRD"].includes(me.role)) return;

    const params = weekFilter ? `?weekYear=${weekFilter}` : "";
    const res = await fetch(`/api/reports${params}`);
    if (!res.ok) { setError("Gagal memuat laporan"); return; }
    const data = await res.json();
    setUsers(data.users);
    setKpiScores(data.kpiScores);
    setSubmissions(data.submissions);
    setFinalizations(data.finalizations);
  }, [weekFilter]);

  useEffect(() => { load(); }, [load]);

  if (role && !["ADMIN","MANAGER","HRD"].includes(role)) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Laporan</h1>
        <div className="card text-sm text-slate-600">Halaman ini hanya untuk Admin, Manager, dan HRD.</div>
      </div>
    );
  }

  const TABS = [
    { key: "kpi",          label: `KPI (${kpiScores.length})`           },
    { key: "submissions",  label: `Submission (${submissions.length})`  },
    { key: "finalization", label: `Finalisasi (${finalizations.length})` },
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan</h1>
        <p className="text-sm text-slate-600">Seluruh laporan KPI, submission, dan finalisasi mingguan</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="card"><p className="text-sm text-slate-500">Total Karyawan</p><p className="mt-1 text-3xl font-bold text-brand-700">{users.filter(u=>u.role==="MEMBER").length}</p></div>
        <div className="card"><p className="text-sm text-slate-500">KPI Dihitung</p><p className="mt-1 text-3xl font-bold text-brand-700">{kpiScores.length}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Submission</p><p className="mt-1 text-3xl font-bold text-brand-700">{submissions.length}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Finalisasi</p><p className="mt-1 text-3xl font-bold text-brand-700">{finalizations.length}</p></div>
      </div>

      {/* Filter minggu */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Filter Minggu (YYYY-WW)</label>
          <input className="input" value={weekFilter} onChange={e => setWeekFilter(e.target.value)} placeholder="kosong = semua minggu" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-t-lg px-4 py-2 text-sm font-medium transition ${tab===t.key ? "border-b-2 border-brand-600 text-brand-700" : "text-slate-600 hover:text-brand-600"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: KPI */}
      {tab === "kpi" && (
        <div className="space-y-3">
          {kpiScores.map((s, i) => (
            <div key={i} className="card flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-slate-900">{s.user.name}</p>
                <p className="text-xs text-slate-500">Minggu {s.weekYear}</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-brand-700">{s.finalScore}</p>
                <p className="text-xs text-slate-400">raw {s.rawScore} + bonus {s.bonus}</p>
              </div>
            </div>
          ))}
          {kpiScores.length === 0 && <p className="text-sm text-slate-500">Belum ada data KPI.</p>}
        </div>
      )}

      {/* Tab: Submission */}
      {tab === "submissions" && (
        <div className="space-y-3">
          {submissions.map(s => (
            <div key={s.id} className="card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">{s.employee.name}</p>
                  <p className="text-xs text-slate-500">{s.task.title} · Minggu {s.weekYear}</p>
                </div>
                <span className={`badge ${REVIEW_BADGE[s.review?.status ?? "PENDING"]}`}>
                  {s.review?.status ?? "Belum direview"}
                </span>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2">{s.content}</p>
              {s.review && (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="badge bg-slate-100 text-slate-700">Q:{s.review.qualityScore}</span>
                  <span className="badge bg-slate-100 text-slate-700">T:{s.review.timelinessScore}</span>
                  <span className="badge bg-slate-100 text-slate-700">C:{s.review.completenessScore}</span>
                  <span className="badge bg-slate-100 text-slate-700">Col:{s.review.collaborationScore}</span>
                  <span className="badge bg-slate-100 text-slate-700">I:{s.review.initiativeScore}</span>
                </div>
              )}
            </div>
          ))}
          {submissions.length === 0 && <p className="text-sm text-slate-500">Belum ada submission.</p>}
        </div>
      )}

      {/* Tab: Finalisasi */}
      {tab === "finalization" && (
        <div className="space-y-3">
          {finalizations.map((f, i) => (
            <div key={i} className="card flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-brand-700">Minggu {f.weekYear}</p>
                {f.notes && <p className="text-sm text-slate-600">{f.notes}</p>}
              </div>
              <p className="text-xs text-slate-500">Oleh: {f.finalizer.name}</p>
            </div>
          ))}
          {finalizations.length === 0 && <p className="text-sm text-slate-500">Belum ada finalisasi.</p>}
        </div>
      )}
    </div>
  );
}
