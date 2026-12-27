"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

interface ProjectMemberUser {
  id: number;
  name: string;
  email: string;
}

interface Project {
  id: number;
  name: string;
  owner: { id: number; name: string };
  members: { userId: number; user: ProjectMemberUser }[];
}

interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string | null;
  projectId: number;
  project: { id: number; name: string };
  assignee: { id: number; name: string } | null;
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

const PRIORITY_BADGE: Record<string, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-brand-100 text-brand-700",
  HIGH: "bg-red-100 text-red-700",
};

function formatDue(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isOverdue(task: Task): boolean {
  return Boolean(
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "DONE"
  );
}

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");

  // Form buat tugas baru
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");

  // Form edit tugas (inline pada kartu tugas)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState("MEDIUM");
  const [editAssignee, setEditAssignee] = useState("");
  const [editDue, setEditDue] = useState("");

  const canManage = role === "ADMIN" || role === "MANAGER";

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (projectFilter) params.set("projectId", projectFilter);
    if (assigneeFilter) params.set("assigneeId", assigneeFilter);
    const tasksUrl = params.toString()
      ? `/api/tasks?${params.toString()}`
      : "/api/tasks";
    const [tasksRes, projectsRes, meRes] = await Promise.all([
      fetch(tasksUrl),
      fetch("/api/projects"),
      fetch("/api/auth/me"),
    ]);
    if (tasksRes.ok) setTasks((await tasksRes.json()).tasks);
    if (projectsRes.ok) setProjects((await projectsRes.json()).projects);
    if (meRes.ok) setRole((await meRes.json()).user.role);
  }, [statusFilter, projectFilter, assigneeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function projectMembers(pid: string | number): ProjectMemberUser[] {
    const project = projects.find((p) => String(p.id) === String(pid));
    return project ? project.members.map((m) => m.user) : [];
  }

  // Daftar anggota unik dari semua proyek yang terlihat (untuk filter assignee).
  const memberMap = new Map<number, ProjectMemberUser>();
  projects.forEach((p) =>
    p.members.forEach((m) => memberMap.set(m.user.id, m.user))
  );
  const allMembers: ProjectMemberUser[] = Array.from(memberMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        projectId: Number(projectId),
        assigneeId: assigneeId ? Number(assigneeId) : null,
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal membuat tugas");
      return;
    }
    setTitle("");
    setDescription("");
    setAssigneeId("");
    setPriority("MEDIUM");
    setDueDate("");
    await load();
  }

  async function onStatusChange(taskId: number, status: string) {
    setError(null);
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

  function startEdit(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditPriority(task.priority);
    setEditAssignee(task.assignee ? String(task.assignee.id) : "");
    setEditDue(toDateInput(task.dueDate));
  }

  async function onSaveEdit(taskId: number) {
    setError(null);
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editTitle,
        description: editDescription,
        priority: editPriority,
        assigneeId: editAssignee ? Number(editAssignee) : null,
        dueDate: editDue ? new Date(editDue).toISOString() : null,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menyimpan perubahan tugas");
      return;
    }
    setEditingId(null);
    await load();
  }

  async function onDelete(taskId: number) {
    if (!confirm("Hapus tugas ini?")) return;
    setError(null);
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menghapus tugas");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tugas</h1>
        <p className="text-sm text-slate-600">
          CRUD tugas lengkap: status, deadline, prioritas, dan assignee
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      <div className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="filter-status">
            Filter Status
          </label>
          <select
            id="filter-status"
            className="input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="filter-project">
            Filter Proyek
          </label>
          <select
            id="filter-project"
            className="input"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="">Semua proyek</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="filter-assignee">
            Filter Anggota
          </label>
          <select
            id="filter-assignee"
            className="input"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
          >
            <option value="">Semua anggota</option>
            {allMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {canManage && (
        <form onSubmit={onCreate} className="card space-y-4">
          <h2 className="font-semibold text-slate-800">Tugas Baru</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label" htmlFor="task-title">
                Judul Tugas
              </label>
              <input
                id="task-title"
                required
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Review desain halaman utama"
              />
            </div>
            <div>
              <label className="label" htmlFor="task-project">
                Proyek
              </label>
              <select
                id="task-project"
                required
                className="input"
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setAssigneeId("");
                }}
              >
                <option value="">Pilih proyek...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="task-assignee">
                Assign ke Anggota
              </label>
              <select
                id="task-assignee"
                className="input"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={!projectId}
              >
                <option value="">Belum di-assign</option>
                {projectMembers(projectId).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="task-priority">
                Prioritas
              </label>
              <select
                id="task-priority"
                className="input"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="LOW">Rendah</option>
                <option value="MEDIUM">Sedang</option>
                <option value="HIGH">Tinggi</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="task-due">
                Deadline
              </label>
              <input
                id="task-due"
                type="date"
                className="input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="task-desc">
                Deskripsi
              </label>
              <input
                id="task-desc"
                className="input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detail tugas (opsional)"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Tambah Tugas
          </button>
        </form>
      )}

      <div className="space-y-3">
        {tasks.map((task) =>
          editingId === task.id ? (
            <div key={task.id} className="card space-y-3 border-brand-300">
              <h3 className="font-semibold text-brand-700">Edit Tugas</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="label">Judul</label>
                  <input
                    className="input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Assign ke</label>
                  <select
                    className="input"
                    value={editAssignee}
                    onChange={(e) => setEditAssignee(e.target.value)}
                  >
                    <option value="">Belum di-assign</option>
                    {projectMembers(task.projectId).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Prioritas</label>
                  <select
                    className="input"
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                  >
                    <option value="LOW">Rendah</option>
                    <option value="MEDIUM">Sedang</option>
                    <option value="HIGH">Tinggi</option>
                  </select>
                </div>
                <div>
                  <label className="label">Deadline</label>
                  <input
                    type="date"
                    className="input"
                    value={editDue}
                    onChange={(e) => setEditDue(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Deskripsi</label>
                  <input
                    className="input"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button className="btn-primary" onClick={() => onSaveEdit(task.id)}>
                  Simpan
                </button>
                <button className="btn-secondary" onClick={() => setEditingId(null)}>
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <div
              key={task.id}
              className="card flex flex-wrap items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900">{task.title}</p>
                {task.description && (
                  <p className="mt-0.5 text-sm text-slate-500">{task.description}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="badge bg-slate-100 text-slate-600">
                    {task.project.name}
                  </span>
                  <span className={`badge ${STATUS_BADGE[task.status] ?? ""}`}>
                    {STATUS_OPTIONS.find((s) => s.value === task.status)?.label ?? task.status}
                  </span>
                  <span className={`badge ${PRIORITY_BADGE[task.priority] ?? ""}`}>
                    Prioritas: {task.priority}
                  </span>
                  {task.assignee && (
                    <span className="badge bg-brand-50 text-brand-700">
                      {task.assignee.name}
                    </span>
                  )}
                  {formatDue(task.dueDate) && (
                    <span
                      className={`badge ${
                        isOverdue(task)
                          ? "bg-red-100 text-red-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Deadline: {formatDue(task.dueDate)}
                      {isOverdue(task) ? " (terlambat)" : ""}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="input w-auto"
                  value={task.status}
                  onChange={(e) => onStatusChange(task.id, e.target.value)}
                  aria-label={`Ubah status tugas ${task.title}`}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                {canManage && (
                  <>
                    <button className="btn-secondary" onClick={() => startEdit(task)}>
                      Edit
                    </button>
                    <button
                      className="btn-secondary text-red-600"
                      onClick={() => onDelete(task.id)}
                    >
                      Hapus
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        )}
        {tasks.length === 0 && (
          <p className="text-sm text-slate-500">Belum ada tugas yang ditampilkan.</p>
        )}
      </div>
    </div>
  );
}
