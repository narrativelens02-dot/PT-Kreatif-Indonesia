"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";

interface ProjectMember {
  userId: number;
  user: { id: number; name: string; email: string; role: string };
}

interface ProjectTask {
  id: number;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: number; name: string } | null;
}

interface ProjectDetail {
  id: number;
  name: string;
  description: string;
  ownerId: number;
  owner: { id: number; name: string };
  members: ProjectMember[];
  tasks: ProjectTask[];
}

const STATUS_OPTIONS = [
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "DONE", label: "Done" },
];

const STATUS_BADGE: Record<string, string> = {
  TODO: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  DONE: "bg-emerald-100 text-emerald-700",
};

function formatDue(iso: string | null): string | null {
  return iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params?.id;
  const router = useRouter();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [myId, setMyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [memberEmail, setMemberEmail] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskDue, setTaskDue] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");

  // Form edit proyek
  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const load = useCallback(async () => {
    if (!projectId) return;
    const [detailRes, meRes] = await Promise.all([
      fetch(`/api/projects/${projectId}`),
      fetch("/api/auth/me"),
    ]);
    if (detailRes.ok) {
      const detail = (await detailRes.json()).project as ProjectDetail;
      setProject(detail);
      setEditName(detail.name);
      setEditDescription(detail.description);
    } else setError("Gagal memuat proyek");
    if (meRes.ok) {
      const me = (await meRes.json()).user;
      setRole(me.role);
      setMyId(me.id);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const isAdmin = role === "ADMIN";
  const isOwnerManager = role === "MANAGER" && project?.ownerId === myId;
  const canManageProject = isAdmin || isOwnerManager;

  async function onEditProject(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, description: editDescription }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menyimpan perubahan proyek");
      return;
    }
    setShowEdit(false);
    await load();
  }

  async function onDeleteProject() {
    if (!confirm("Hapus proyek ini beserta seluruh anggota dan tugasnya?")) return;
    setError(null);
    const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menghapus proyek");
      return;
    }
    router.push("/dashboard/projects");
  }

  async function onAddMember(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch(`/api/projects/${projectId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: memberEmail }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal menambah anggota");
      return;
    }
    setMemberEmail("");
    await load();
  }

  async function onRemoveMember(userId: number) {
    if (!confirm("Keluarkan anggota ini dari proyek?")) return;
    setError(null);
    const res = await fetch(`/api/projects/${projectId}/members?userId=${userId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal mengeluarkan anggota");
      return;
    }
    await load();
  }

  async function onCreateTask(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: taskTitle,
        projectId: Number(projectId),
        priority: taskPriority,
        dueDate: taskDue ? new Date(taskDue).toISOString() : null,
        assigneeId: taskAssignee ? Number(taskAssignee) : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal membuat tugas");
      return;
    }
    setTaskTitle("");
    setTaskDue("");
    setTaskAssignee("");
    setTaskPriority("MEDIUM");
    await load();
  }

  async function onTaskStatus(taskId: number, status: string) {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal mengubah status tugas");
      return;
    }
    await load();
  }

  async function onDeleteTask(taskId: number) {
    if (!confirm("Hapus tugas ini dari proyek?")) return;
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menghapus tugas");
      return;
    }
    await load();
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/projects" className="btn-secondary">
          &larr; Kembali ke Proyek
        </Link>
        <p className="text-sm text-slate-500">Memuat proyek...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard/projects" className="text-sm text-brand-600 hover:underline">
            &larr; Kembali ke Proyek
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{project.name}</h1>
          <p className="text-sm text-slate-600">
            {project.description || "Tanpa deskripsi"} — Pemilik: {project.owner.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/tasks" className="btn-secondary">
            Kelola Semua Tugas
          </Link>
          {canManageProject && (
            <button className="btn-secondary" onClick={() => setShowEdit((v) => !v)}>
              {showEdit ? "Tutup Edit" : "Edit Proyek"}
            </button>
          )}
          {isAdmin && (
            <button className="btn-secondary text-red-600" onClick={onDeleteProject}>
              Hapus Proyek
            </button>
          )}
        </div>
      </div>

      {showEdit && canManageProject && (
        <form onSubmit={onEditProject} className="card space-y-4">
          <h2 className="font-semibold text-slate-800">Edit Proyek</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="edit-project-name">
                Nama Proyek
              </label>
              <input
                id="edit-project-name"
                required
                className="input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="edit-project-desc">
                Deskripsi
              </label>
              <input
                id="edit-project-desc"
                className="input"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Simpan Perubahan
          </button>
        </form>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      <section className="card space-y-4">
        <h2 className="font-semibold text-slate-800">Anggota Proyek</h2>
        <ul className="space-y-2">
          {project.members.map((m) => (
            <li
              key={m.userId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm"
            >
              <span>
                <span className="font-medium text-slate-800">{m.user.name}</span>{" "}
                <span className="text-xs text-slate-400">{m.user.email}</span>
                {m.userId === project.ownerId && (
                  <span className="badge ml-2 bg-brand-100 text-brand-700">Pemilik</span>
                )}
              </span>
              {canManageProject && m.userId !== project.ownerId && (
                <button
                  className="btn-secondary text-red-600"
                  onClick={() => onRemoveMember(m.userId)}
                >
                  Keluarkan
                </button>
              )}
            </li>
          ))}
        </ul>
        {canManageProject && (
          <form onSubmit={onAddMember} className="flex flex-wrap items-end gap-3">
            <div className="min-w-64 flex-1">
              <label className="label" htmlFor="add-member-email">
                Tambah Anggota (email user terdaftar)
              </label>
              <input
                id="add-member-email"
                type="email"
                required
                className="input"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="nama@kreatif.id"
              />
            </div>
            <button type="submit" className="btn-primary">
              Tambahkan
            </button>
          </form>
        )}
      </section>

      <section className="card space-y-4">
        <h2 className="font-semibold text-slate-800">Tugas Proyek</h2>

        {canManageProject && (
          <form onSubmit={onCreateTask} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor="detail-task-title">
                Judul Tugas
              </label>
              <input
                id="detail-task-title"
                required
                className="input"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="detail-task-assignee">
                Assign ke
              </label>
              <select
                id="detail-task-assignee"
                className="input"
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
              >
                <option value="">Belum di-assign</option>
                {project.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="detail-task-priority">
                Prioritas
              </label>
              <select
                id="detail-task-priority"
                className="input"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
              >
                <option value="LOW">Rendah</option>
                <option value="MEDIUM">Sedang</option>
                <option value="HIGH">Tinggi</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="detail-task-due">
                Deadline
              </label>
              <input
                id="detail-task-due"
                type="date"
                className="input"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <button type="submit" className="btn-primary">
                Tambah Tugas ke Proyek Ini
              </button>
            </div>
          </form>
        )}

        <ul className="space-y-2">
          {project.tasks.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">{t.title}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                  <span className={`badge ${STATUS_BADGE[t.status] ?? ""}`}>
                    {STATUS_OPTIONS.find((s) => s.value === t.status)?.label ?? t.status}
                  </span>
                  <span className="badge bg-slate-100 text-slate-600">
                    Prioritas: {t.priority}
                  </span>
                  {t.assignee && (
                    <span className="badge bg-brand-50 text-brand-700">{t.assignee.name}</span>
                  )}
                  {formatDue(t.dueDate) && (
                    <span className="badge bg-slate-100 text-slate-600">
                      Deadline: {formatDue(t.dueDate)}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="input w-auto"
                  value={t.status}
                  onChange={(e) => onTaskStatus(t.id, e.target.value)}
                  aria-label={`Ubah status tugas ${t.title}`}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                {canManageProject && (
                  <button
                    className="btn-secondary text-red-600"
                    onClick={() => onDeleteTask(t.id)}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </li>
          ))}
          {project.tasks.length === 0 && (
            <li className="text-sm text-slate-500">Belum ada tugas di proyek ini.</li>
          )}
        </ul>
      </section>
    </div>
  );
}
