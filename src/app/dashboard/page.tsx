"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ScrollReveal } from "@/components/ScrollReveal";

interface Stats {
  totalProjects:    number;
  totalTasks:       number;
  doneTasks:        number;
  inProgressTasks:  number;
  totalSubmissions: number;
  pendingReviews:   number;
  myKpi:            { finalScore: number; rawScore: number; bonus: number; weekYear: string } | null;
  avgKpiThisWeek:   number | null;
  totalEmployees:   number | null;
  currentWeek:      string;
}

function StatCard({ title, value, sub, accent, href }: {
  title: string; value: string | number; sub?: string; accent: string; href?: string;
}) {
  const inner = (
    <div className="card h-full">
      <p className="text-sm text-slate-500">{title}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
  return href ? <Link href={href} className="block hover:scale-[1.02] transition-transform">{inner}</Link> : inner;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [role,  setRole]  = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/stats"), fetch("/api/auth/me")])
      .then(async ([sRes, mRes]) => {
        if (!sRes.ok) throw new Error("Gagal memuat statistik");
        setStats(await sRes.json());
        if (mRes.ok) setRole((await mRes.json()).user.role);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const isMember     = role === "MEMBER";
  const isHrd        = role === "HRD";
  const isPrivileged = role === "ADMIN" || role === "MANAGER" || role === "HRD";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">
          {stats ? `Minggu ${stats.currentWeek}` : "Memuat..."}
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      {/* KPI pribadi — tampil untuk semua role */}
      {stats?.myKpi && (
        <ScrollReveal>
          <div className="rounded-xl border-2 border-brand-200 bg-brand-50 p-5 transition-all duration-200 hover:shadow-md">
            <p className="text-sm font-medium text-brand-700">Skor KPI Anda — Minggu {stats.myKpi.weekYear}</p>
            <div className="mt-3 flex flex-wrap items-end gap-6">
              <div>
                <p className="text-5xl font-extrabold text-brand-700">{stats.myKpi.finalScore}</p>
                <p className="mt-1 text-xs text-slate-500">
                  raw {stats.myKpi.rawScore} + bonus {stats.myKpi.bonus}
                </p>
              </div>
              <div className="flex-1 min-w-48">
                <div className="h-3 w-full rounded-full bg-brand-200">
                  <div
                    className="h-3 rounded-full bg-brand-600 transition-all"
                    style={{ width: `${stats.myKpi.finalScore}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">{stats.myKpi.finalScore}/100</p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      )}

      {/* Grid statistik — disesuaikan per role */}
      <ScrollReveal delay={100}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {!isMember && !isHrd && (
          <StatCard title="Total Proyek" value={stats?.totalProjects ?? "—"}
            accent="text-brand-700" href="/dashboard/projects" />
        )}
        {!isHrd && (
          <StatCard title="Total Tugas" value={stats?.totalTasks ?? "—"}
            sub={`${stats?.inProgressTasks ?? 0} dikerjakan`}
            accent="text-brand-600" href="/dashboard/tasks" />
        )}
        {!isHrd && (
          <StatCard title="Tugas Selesai" value={stats?.doneTasks ?? "—"}
            accent="text-emerald-600" />
        )}
        <StatCard
          title={isMember ? "Submission Saya" : "Total Submission"}
          value={stats?.totalSubmissions ?? "—"}
          accent="text-amber-600" href="/dashboard/submissions" />
        {(role === "ADMIN" || role === "MANAGER") && (
          <StatCard title="Menunggu Review" value={stats?.pendingReviews ?? "—"}
            sub="perlu tindakan" accent="text-red-600" href="/dashboard/submissions" />
        )}
        {isPrivileged && stats?.totalEmployees !== null && (
          <StatCard title="Karyawan" value={stats?.totalEmployees ?? "—"}
            accent="text-slate-700" href="/dashboard/team" />
        )}
        {isPrivileged && (
          <StatCard
            title={`Rata-rata KPI Minggu Ini`}
            value={stats?.avgKpiThisWeek !== null ? (stats?.avgKpiThisWeek ?? "—") : "—"}
            sub="semua karyawan" accent="text-purple-600" href="/dashboard/kpi" />
        )}
        </div>
      </ScrollReveal>

      {/* Quick links berdasarkan role */}
      <ScrollReveal delay={180}>
        <div className="card space-y-3">
        <h2 className="font-semibold text-slate-800">Aksi Cepat</h2>
        <div className="flex flex-wrap gap-3">
          {(role === "ADMIN" || role === "MANAGER") && (
            <>
              <Link href="/dashboard/submissions" className="btn-primary">Review Pekerjaan</Link>
              <Link href="/dashboard/kpi"         className="btn-secondary">Hitung KPI</Link>
              <Link href="/dashboard/projects"    className="btn-secondary">Kelola Proyek</Link>
            </>
          )}
          {role === "HRD" && (
            <>
              <Link href="/dashboard/reports" className="btn-primary">Lihat Laporan</Link>
              <Link href="/dashboard/kpi"     className="btn-secondary">Finalisasi KPI</Link>
              <Link href="/dashboard/team"    className="btn-secondary">Kelola Tim</Link>
            </>
          )}
          {role === "MEMBER" && (
            <>
              <Link href="/dashboard/submissions" className="btn-primary">Kirim Pekerjaan</Link>
              <Link href="/dashboard/tasks"       className="btn-secondary">Lihat Tugas Saya</Link>
              <Link href="/dashboard/kpi"         className="btn-secondary">Skor KPI Saya</Link>
            </>
          )}
        </div>
      </div>
      </ScrollReveal>
    </div>
  );
}
