"use client";
"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";

interface Task { id: number; title: string; status: string }
interface Submission {
  id: number; content: string; fileUrl: string | null; weekYear: string; createdAt: string;
  task: { id: number; title: string; status: string };
  employee: { id: number; name: string; role: string };
  review: Review | null;
}
interface Review {
  id: number; qualityScore: number; timelinessScore: number;
  completenessScore: number; collaborationScore: number; initiativeScore: number;
  notes: string; status: string; reviewedAt: string;
}

const STATUS_BADGE: Record<string, string> = {
  PENDING:  "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REVISION: "bg-red-100 text-red-700",
};

const REVIEW_FIELDS = [
  { key: "qualityScore",       label: "Kualitas (30%)" },
  { key: "timelinessScore",    label: "Ketepatan Waktu (25%)" },
  { key: "completenessScore",  label: "Kelengkapan (20%)" },
  { key: "collaborationScore", label: "Kolaborasi (15%)" },
  { key: "initiativeScore",    label: "Inisiatif (10%)" },
] as const;

export default function SubmissionsPage() {
  const [role, setRole]               = useState<string | null>(null);
  const [myId, setMyId]               = useState<number | null>(null);
  const [tasks, setTasks]             = useState<Task[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [error, setError]             = useState<string | null>(null);

  // form kirim pekerjaan
  const [taskId, setTaskId]   = useState("");
  const [content, setContent] = useState("");
  const [fileUrl, setFileUrl] = useState("");

  // form review (Manager)
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [scores, setScores] = useState({ qualityScore:0,timelinessScore:0,completenessScore:0,collaborationScore:0,initiativeScore:0 });
  const [reviewNotes, setReviewNotes]   = useState("");
  const [reviewStatus, setReviewStatus] = useState("APPROVED");

  const isPrivileged = role === "ADMIN" || role === "MANAGER" || role === "HRD";

  const load = useCallback(async () => {
    const [subRes, meRes, taskRes] = await Promise.all([
      fetch("/api/submissions"),
      fetch("/api/auth/me"),
      fetch("/api/tasks"),
    ]);
    if (subRes.ok)  setSubmissions((await subRes.json()).submissions);
    if (meRes.ok)   { const me = (await meRes.json()).user; setRole(me.role); setMyId(me.id); }
    if (taskRes.ok) {
      const all = (await taskRes.json()).tasks as Task[];
      setTasks(all);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault(); setError(null);
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: Number(taskId), content, fileUrl: fileUrl || undefined }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Gagal mengirim"); return; }
    setContent(""); setFileUrl(""); await load();
  }

  async function onReview(submissionId: number) {
    setError(null);
    const res = await fetch(`/api/submissions/${submissionId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...scores, notes: reviewNotes, status: reviewStatus }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Gagal menyimpan review"); return; }
    setReviewingId(null);
    setScores({ qualityScore:0,timelinessScore:0,completenessScore:0,collaborationScore:0,initiativeScore:0 });
    setReviewNotes(""); setReviewStatus("APPROVED");
    await load();
  }

  function openReview(sub: Submission) {
    setReviewingId(sub.id);
    if (sub.review) {
      setScores({
        qualityScore: sub.review.qualityScore, timelinessScore: sub.review.timelinessScore,
        completenessScore: sub.review.completenessScore, collaborationScore: sub.review.collaborationScore,
        initiativeScore: sub.review.initiativeScore,
      });
      setReviewNotes(sub.review.notes);
      setReviewStatus(sub.review.status);
    }
  }

  // tugas yang bisa dikirimkan oleh MEMBER (di-assign ke dirinya, belum ada submission)
  const submittedTaskIds = new Set(submissions.filter(s => s.employee.id === myId).map(s => s.task.id));
  const myTasks = tasks.filter(t => !submittedTaskIds.has(t.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hasil Pekerjaan</h1>
        <p className="text-sm text-slate-600">Kirim pekerjaan, lihat status review, dan skor checklist</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {/* Form kirim pekerjaan — MEMBER & ADMIN/MANAGER */}
      {(role === "MEMBER" || role === "ADMIN" || role === "MANAGER") && (
        <form onSubmit={onSubmit} className="card space-y-4">
          <h2 className="font-semibold text-slate-800">Kirim Hasil Pekerjaan</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="sub-task">Tugas</label>
              <select id="sub-task" required className="input" value={taskId} onChange={e => setTaskId(e.target.value)}>
                <option value="">Pilih tugas...</option>
                {myTasks.map(t => (
                  <option key={t.id} value={t.id}>{t.title} [{t.status}]</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="sub-file">URL Lampiran (opsional)</label>
              <input id="sub-file" className="input" value={fileUrl} onChange={e => setFileUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="sub-content">Deskripsi Hasil Pekerjaan</label>
              <textarea id="sub-content" required rows={3} className="input" value={content} onChange={e => setContent(e.target.value)} placeholder="Jelaskan apa yang sudah diselesaikan..." />
            </div>
          </div>
          <button type="submit" className="btn-primary">Kirim Pekerjaan</button>
        </form>
      )}

      {/* Daftar submission */}
      <div className="space-y-4">
        {submissions.map(sub => (
          <div key={sub.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-900">{sub.task.title}</p>
                <p className="text-xs text-slate-500">
                  Oleh: <span className="font-medium">{sub.employee.name}</span> · Minggu {sub.weekYear}
                </p>
              </div>
              <span className={`badge ${STATUS_BADGE[sub.review?.status ?? "PENDING"]}`}>
                {sub.review?.status ?? "Belum direview"}
              </span>
            </div>
            <p className="text-sm text-slate-700">{sub.content}</p>
            {sub.fileUrl && (
              <a href={sub.fileUrl} target="_blank" rel="noreferrer" className="text-sm text-brand-600 hover:underline">
                📎 Lihat Lampiran
              </a>
            )}

            {/* Tampilkan skor review jika sudah ada */}
            {sub.review && (
              <div className="rounded-lg bg-brand-50 p-3">
                <p className="mb-2 text-xs font-semibold text-brand-700">Checklist Review</p>
                <div className="grid grid-cols-2 gap-1 text-xs sm:grid-cols-5">
                  {REVIEW_FIELDS.map(f => (
                    <div key={f.key} className="rounded bg-white px-2 py-1 text-center">
                      <div className="font-bold text-brand-700">{sub.review![f.key]}</div>
                      <div className="text-slate-500">{f.label.split(" (")[0]}</div>
                    </div>
                  ))}
                </div>
                {sub.review.notes && <p className="mt-2 text-xs text-slate-600">Catatan: {sub.review.notes}</p>}
              </div>
            )}

            {/* Tombol review untuk Manager/Admin */}
            {(role === "MANAGER" || role === "ADMIN") && reviewingId !== sub.id && (
              <button className="btn-secondary" onClick={() => openReview(sub)}>
                {sub.review ? "Edit Review" : "Beri Review"}
              </button>
            )}

            {/* Form review inline */}
            {reviewingId === sub.id && (
              <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 space-y-3">
                <h3 className="font-semibold text-brand-800">Checklist Review (0–100 tiap item)</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {REVIEW_FIELDS.map(f => (
                    <div key={f.key}>
                      <label className="label">{f.label}</label>
                      <input type="number" min={0} max={100} className="input"
                        value={scores[f.key]}
                        onChange={e => setScores(s => ({ ...s, [f.key]: Number(e.target.value) }))} />
                    </div>
                  ))}
                  <div>
                    <label className="label">Status</label>
                    <select className="input" value={reviewStatus} onChange={e => setReviewStatus(e.target.value)}>
                      <option value="PENDING">Pending</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REVISION">Perlu Revisi</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Catatan</label>
                    <input className="input" value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} placeholder="Catatan untuk karyawan..." />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="btn-primary" onClick={() => onReview(sub.id)}>Simpan Review</button>
                  <button className="btn-secondary" onClick={() => setReviewingId(null)}>Batal</button>
                </div>
              </div>
            )}
          </div>
        ))}
        {submissions.length === 0 && <p className="text-sm text-slate-500">Belum ada submission.</p>}
      </div>
    </div>
  );
}
