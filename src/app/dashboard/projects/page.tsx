"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

interface Project {
  id: number;
  name: string;
  description: string;
  owner: { id: number; name: string };
  members: { userId: number; user: { id: number; name: string } }[];
  _count: { tasks: number; members: number };
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canCreate = role === "ADMIN" || role === "MANAGER";

  const load = useCallback(async () => {
    const [projectsRes, meRes] = await Promise.all([
      fetch("/api/projects"),
      fetch("/api/auth/me"),
    ]);
    if (projectsRes.ok) setProjects((await projectsRes.json()).projects);
    if (meRes.ok) setRole((await meRes.json()).user.role);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal membuat proyek");
        return;
      }
      setName("");
      setDescription("");
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Proyek</h1>
        <p className="text-sm text-slate-600">
          Buka detail proyek untuk mengelola anggota dan tugasnya
        </p>
      </div>

      {canCreate && (
        <form onSubmit={onCreate} className="card space-y-4">
          <h2 className="font-semibold text-slate-800">Proyek Baru</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="project-name">
                Nama Proyek
              </label>
              <input
                id="project-name"
                required
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Aplikasi Mobile Client"
              />
            </div>
            <div>
              <label className="label" htmlFor="project-desc">
                Deskripsi (opsional)
              </label>
              <input
                id="project-desc"
                className="input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi singkat"
              />
            </div>
          </div>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
          )}
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Menyimpan..." : "Tambah Proyek"}
          </button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <div key={project.id} className="card flex flex-col">
            <h3 className="font-semibold text-brand-700">{project.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-slate-600">
              {project.description || "Tanpa deskripsi"}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="badge bg-brand-100 text-brand-700">
                {project._count.tasks} tugas
              </span>
              <span className="badge bg-slate-100 text-slate-600">
                {project._count.members} anggota
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Pemilik: {project.owner.name}
              {project.members.length > 0 && (
                <>
                  {" "}
                  &middot; Anggota:{" "}
                  {project.members.map((m) => m.user.name).slice(0, 3).join(", ")}
                  {project.members.length > 3 ? ", ..." : ""}
                </>
              )}
            </p>
            <Link href={`/dashboard/projects/${project.id}`} className="btn-secondary mt-4">
              Kelola Anggota &amp; Tugas
            </Link>
          </div>
        ))}
        {projects.length === 0 && (
          <p className="text-sm text-slate-500">
            Belum ada proyek yang bisa dilihat Anda.
          </p>
        )}
      </div>
    </div>
  );
}
