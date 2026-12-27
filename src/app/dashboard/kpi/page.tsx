"use client";
"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";

interface KpiScore {
  id: number; weekYear: string; rawScore: number; bonus: number; finalScore: number;
  breakdown: { quality:number; timeliness:number; completeness:number; collaboration:number; initiative:number; tasksDone:number; tasksLate:number };
  user: { id: number; name: string; role: string };
}
interface TeamUser { id: number; name: string; role: string }
interface Finalization { id:number; weekYear:string; notes:string; finalizer:{ id:number; name:string } }

function ScoreBar({ value }: { value: number }) {
  const color = value >= 80 ? "bg-emerald-500" : value >= 60 ? "bg-amber-400" : "bg-red-400";
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 rounded-full bg-slate-200">
        <div className={`h-2 rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="w-10 text-right text-sm font-semibold">{value}</span>
    </div>
  );
}

export default function KpiPage() {
  const [role, setRole]                 = useState<string | null>(null);
  const [scores, setScores]             = useState<KpiScore[]>([]);
  const [users, setUsers]               = useState<TeamUser[]>([]);
  const [finalizations, setFinalizations] = useState<Finalization[]>([]);
  const [error, setError]               = useState<string | null>(null);

  // filter
  const [weekFilter, setWeekFilter]   = useState("");
  const [userFilter, setUserFilter]   = useState("");

  // form hitung KPI (Manager/Admin)
  const [calcUser, setCalcUser]   = useState("");
  const [calcWeek, setCalcWeek]   = useState("");

  // form finalisasi (HRD/Admin)
  const [finWeek, setFinWeek]   = useState("");
  const [finNotes, setFinNotes] = useState("");

  const isPrivileged = role === "ADMIN" || role === "MANAGER" || role === "HRD";

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (weekFilter) params.set("weekYear", weekFilter);
    if (userFilter) params.set("userId",   userFilter);
    const [kpiRes, meRes, finRes] = await Promise.all([
      fetch(`/api/kpi${params.toString() ? "?" + params : ""}`),
      fetch("/api/auth/me"),
      fetch("/api/kpi/finalize"),
    ]);
    if (kpiRes.ok)  setScores((await kpiRes.json()).scores);
    if (finRes.ok)  setFinalizations((await finRes.json()).history);
    if (meRes.ok) {
      const me = (await meRes.json()).user; setRole(me.role);
      if (["ADMIN","MANAGER","HRD"].includes(me.role)) {
        const usersRes = await fetch("/api/users");
        if (usersRes.ok) setUsers((await usersRes.json()).users);
      }
    }
  }, [weekFilter, userFilter]);

  useEffect(() => { load(); }, [load]);

  async function onCalculate(e: FormEvent) {
    e.preventDefault(); setError(null);
    const res = await fetch("/api/kpi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: Number(calcUser), weekYear: calcWeek || undefined }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Gagal menghitung KPI"); return; }
    setCalcUser(""); setCalcWeek("");
    await load();
  }

  async function onFinalize(e: FormEvent) {
    e.preventDefault(); setError(null);
    const res = await fetch("/api/kpi/finalize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weekYear: finWeek || undefined, notes: finNotes }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Gagal finalisasi"); return; }
    setFinWeek(""); setFinNotes("");
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">KPI</h1>
        <p className="text-sm text-slate-600">
          Rumus: Kualitas×30% + Ketepatan Waktu×25% + Kelengkapan×20% + Kolaborasi×15% + Inisiatif×10% + bonus (maks +5)
        </p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {/* Filter */}
      <div className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Filter Minggu (YYYY-WW)</label>
          <input className="input" value={weekFilter} onChange={e => setWeekFilter(e.target.value)} placeholder="cth: 2026-52" />
        </div>
        {isPrivileged && (
          <div>
            <label className="label">Filter Karyawan</label>
            <select className="input" value={userFilter} onChange={e => setUserFilter(e.target.value)}>
              <option value="">Semua</option>
              {users.filter(u => u.role === "MEMBER").map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Hitung KPI — Manager/Admin */}
      {(role === "MANAGER" || role === "ADMIN") && (
        <form onSubmit={onCalculate} className="card space-y-3">
          <h2 className="font-semibold text-slate-800">Hitung KPI Karyawan</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">Karyawan</label>
              <select required className="input" value={calcUser} onChange={e => setCalcUser(e.target.value)}>
                <option value="">Pilih karyawan...</option>
                {users.filter(u => u.role === "MEMBER").map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Minggu (kosong = minggu ini)</label>
              <input className="input" value={calcWeek} onChange={e => setCalcWeek(e.target.value)} placeholder="2026-52" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full">Hitung KPI</button>
            </div>
          </div>
        </form>
      )}

      {/* Skor KPI */}
      <div className="space-y-3">
        {scores.map(s => (
          <div key={s.id} className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{s.user.name}</p>
                <p className="text-xs text-slate-500">Minggu {s.weekYear}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-brand-700">{s.finalScore}</p>
                <p className="text-xs text-slate-500">raw {s.rawScore} + bonus {s.bonus}</p>
              </div>
            </div>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div><span className="text-slate-500">Kualitas (30%)</span><ScoreBar value={s.breakdown.quality} /></div>
              <div><span className="text-slate-500">Ketepatan Waktu (25%)</span><ScoreBar value={s.breakdown.timeliness} /></div>
              <div><span className="text-slate-500">Kelengkapan (20%)</span><ScoreBar value={s.breakdown.completeness} /></div>
              <div><span className="text-slate-500">Kolaborasi (15%)</span><ScoreBar value={s.breakdown.collaboration} /></div>
              <div><span className="text-slate-500">Inisiatif (10%)</span><ScoreBar value={s.breakdown.initiative} /></div>
              <div className="flex gap-3 text-slate-600">
                <span className="badge bg-emerald-100 text-emerald-700">{s.breakdown.tasksDone} selesai</span>
                <span className={`badge ${s.breakdown.tasksLate > 0 ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{s.breakdown.tasksLate} terlambat</span>
              </div>
            </div>
          </div>
        ))}
        {scores.length === 0 && <p className="text-sm text-slate-500">Belum ada data KPI.</p>}
      </div>

      {/* Finalisasi — HRD/Admin */}
      {(role === "HRD" || role === "ADMIN") && (
        <div className="space-y-4">
          <form onSubmit={onFinalize} className="card space-y-3">
            <h2 className="font-semibold text-slate-800">Finalisasi Mingguan</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label">Minggu (kosong = minggu ini)</label>
                <input className="input" value={finWeek} onChange={e => setFinWeek(e.target.value)} placeholder="2026-52" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Catatan (opsional)</label>
                <input className="input" value={finNotes} onChange={e => setFinNotes(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn-primary">Finalisasi Minggu Ini</button>
          </form>

          {/* Histori finalisasi */}
          {finalizations.length > 0 && (
            <div className="card space-y-2">
              <h3 className="font-semibold text-slate-800">Histori Finalisasi</h3>
              {finalizations.map(f => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <span className="font-medium text-brand-700">Minggu {f.weekYear}</span>
                  <span className="text-slate-500">oleh {f.finalizer.name}</span>
                  {f.notes && <span className="text-xs text-slate-400">{f.notes}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
