"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface Stats {
  totalProjects: number;
  totalTasks: number;
  doneTasks: number;
  inProgressTasks: number;
}

const STAT_CARDS: { key: keyof Stats; title: string; accent: string }[] = [
  { key: "totalProjects", title: "Total Proyek", accent: "text-brand-700" },
  { key: "totalTasks", title: "Total Tugas", accent: "text-brand-600" },
  { key: "doneTasks", title: "Tugas Selesai", accent: "text-emerald-600" },
  { key: "inProgressTasks", title: "Sedang Dikerjakan", accent: "text-amber-600" },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then(async (res) => {
        if (!res.ok) throw new Error("Gagal memuat statistik");
        return res.json();
      })
      .then(setStats)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-600">Ringkasan statistik proyek dan tugas Anda</p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map((card) => (
          <div key={card.key} className="card">
            <p className="text-sm text-slate-500">{card.title}</p>
            <p className={`mt-2 text-3xl font-bold ${card.accent}`}>
              {stats ? stats[card.key] : "—"}
            </p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Link href="/dashboard/projects" className="btn-primary">
          Kelola Proyek
        </Link>
        <Link href="/dashboard/tasks" className="btn-secondary">
          Lihat Tugas
        </Link>
      </div>
    </div>
  );
}
