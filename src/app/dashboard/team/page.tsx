"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

interface TeamUser {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  totalTasks: number;
  doneTasks: number;
}

interface MemberTask {
  id: number;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  project: { id: number; name: string };
}

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGER", label: "Manager" },
  { value: "MEMBER", label: "Member" },
];

const STATUS_LABEL: Record<string, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
};

const STATUS_BADGE: Record<string, string> = {
  TODO: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  DONE: "bg-emerald-100 text-emerald-700",
};

export default function TeamPage() {
  const [role, setRole] = useState<string | null>(null);
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Form tambah anggota (ADMIN)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState("MEMBER");

  // Tugas per anggota (dibuka sesuai permintaan)
  const [openUserId, setOpenUserId] = useState<number | null>(null);
  const [tasksByUser, setTasksByUser] = useState<Record<number, MemberTask[]>>({});
  const [tasksLoading, setTasksLoading] = useState(false);

  // Tugas yang belum di-assign ke anggota mana pun (untuk dibagikan)
  const [unassignedTasks, setUnassignedTasks] = useState<MemberTask[]>([]);

  const isAdmin = role === "ADMIN";
  const canAddUser = role === "ADMIN" || role === "HRD";

  const load = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) return;
    const me = (await meRes.json()).user;
    setRole(me.role);
    if (me.role === "MEMBER") return;

    const usersRes = await fetch("/api/users");
    if (usersRes.ok) setUsers((await usersRes.json()).users);
    else setError("Gagal memuat daftar tim");

    const tasksRes = await fetch("/api/tasks");
    if (tasksRes.ok) {
      const all = (await tasksRes.json()).tasks as (MemberTask & { assignee: unknown })[];
      setUnassignedTasks(all.filter((t) => !t.assignee));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onAddMember(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role: newRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal menambah anggota");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setNewRole("MEMBER");
    await load();
  }

  async function onChangeRole(userId: number, nextRole: string) {
    setError(null);
    const res = await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal mengubah role");
      await load();
      return;
    }
    await load();
  }

  async function onDeleteUser(userId: number) {
    if (!confirm("Hapus anggota ini beserta keanggotaan proyeknya?")) return;
    setError(null);
    const res = await fetch(`/api/users/${userId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal menghapus anggota");
      return;
    }
    await load();
  }

  async function onToggleTasks(userId: number) {
    setError(null);
    if (openUserId === userId) {
      setOpenUserId(null);
      return;
    }
    setOpenUserId(userId);
    if (tasksByUser[userId]) return;
    setTasksLoading(true);
    const res = await fetch(`/api/tasks?assigneeId=${userId}`);
    setTasksLoading(false);
    if (!res.ok) {
      setError("Gagal memuat tugas anggota");
      return;
    }
    const tasks = (await res.json()).tasks as MemberTask[];
    setTasksByUser((prev) => ({ ...prev, [userId]: tasks }));
  }

  if (role === "MEMBER") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Tim</h1>
        <p className="card text-sm text-slate-600">
          Daftar tim hanya dapat dilihat oleh Admin, Manager, dan HRD.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tim</h1>
        <p className="text-sm text-slate-600">
          Kelola anggota tim, atur role, dan lihat tugas setiap anggota
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      {canAddUser && (
        <form onSubmit={onAddMember} className="card space-y-4">
          <h2 className="font-semibold text-slate-800">Tambah Anggota Baru</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor="member-name">
                Nama
              </label>
              <input
                id="member-name"
                required
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama anggota"
              />
            </div>
            <div>
              <label className="label" htmlFor="member-email">
                Email
              </label>
              <input
                id="member-email"
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@kreatif.id"
              />
            </div>
            <div>
              <label className="label" htmlFor="member-password">
                Password Awal
              </label>
              <input
                id="member-password"
                type="password"
                required
                minLength={8}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
              />
            </div>
            <div>
              <label className="label" htmlFor="member-role">
                Role
              </label>
              <select
                id="member-role"
                className="input"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Tambah Anggota
          </button>
        </form>
      )}

      <div className="space-y-3">
        {users.map((u) => (
          <div key={u.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">
                  {u.name}{" "}
                  <span className="ml-1 text-xs font-normal text-slate-400">{u.email}</span>
                </p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                  <span className="badge bg-brand-100 text-brand-700">
                    {u.totalTasks} tugas ditugaskan
                  </span>
                  <span className="badge bg-emerald-100 text-emerald-700">
                    {u.doneTasks} selesai
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isAdmin ? (
                  <select
                    className="input w-auto"
                    value={u.role}
                    onChange={(e) => onChangeRole(u.id, e.target.value)}
                    aria-label={`Role ${u.name}`}
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="badge bg-slate-100 text-slate-600">{u.role}</span>
                )}
                {isAdmin && (
                  <button
                    className="btn-secondary text-red-600"
                    onClick={() => onDeleteUser(u.id)}
                  >
                    Hapus
                  </button>
                )}
                <button className="btn-secondary" onClick={() => onToggleTasks(u.id)}>
                  {openUserId === u.id ? "Sembunyikan Tugas" : "Lihat Tugas"}
                </button>
              </div>
            </div>

            {openUserId === u.id && (
              <div className="mt-4 rounded-lg bg-brand-50 p-4">
                {tasksLoading && !tasksByUser[u.id] ? (
                  <p className="text-sm text-slate-600">Memuat tugas...</p>
                ) : (tasksByUser[u.id] ?? []).length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Tidak ada tugas yang ditugaskan ke anggota ini.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {(tasksByUser[u.id] ?? []).map((t) => (
                      <li
                        key={t.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-slate-800">{t.title}</span>
                        <span className="flex flex-wrap gap-2 text-xs">
                          <span className="badge bg-slate-100 text-slate-600">
                            {t.project.name}
                          </span>
                          <span className={`badge ${STATUS_BADGE[t.status] ?? ""}`}>
                            {STATUS_LABEL[t.status] ?? t.status}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
        {users.length === 0 && (
          <p className="text-sm text-slate-500">Belum ada anggota tim.</p>
        )}
      </div>

      <section className="card space-y-3">
        <h2 className="font-semibold text-slate-800">
          Tugas Belum Di-assign ({unassignedTasks.length})
        </h2>
        {unassignedTasks.length === 0 ? (
          <p className="text-sm text-slate-600">
            Semua tugas sudah memiliki assignee. Bagus!
          </p>
        ) : (
          <ul className="space-y-2">
            {unassignedTasks.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-800">{t.title}</span>
                <span className="flex flex-wrap gap-2 text-xs">
                  <span className="badge bg-slate-100 text-slate-600">{t.project.name}</span>
                  <span className={`badge ${STATUS_BADGE[t.status] ?? ""}`}>
                    {STATUS_LABEL[t.status] ?? t.status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
