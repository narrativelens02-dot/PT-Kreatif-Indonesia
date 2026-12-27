import Link from "next/link";

import { LandingHeader } from "@/components/LandingHeader";
import { ScrollReveal } from "@/components/ScrollReveal";

const FEATURES = [
  {
    title: "Manajemen Proyek & Tugas",
    desc: "Kelola proyek, prioritas, tenggat waktu, dan penugasan tim dalam satu alur kerja terstruktur.",
  },
  {
    title: "Pengumpulan & Review Checklist",
    desc: "Karyawan mengirim hasil pekerjaan mingguan dan Manager menilai kualitas, ketepatan waktu, serta inisiatif.",
  },
  {
    title: "Perhitungan & Finalisasi KPI",
    desc: "Skor KPI mingguan dihitung otomatis beserta bonus ketepatan waktu dan dapat difinalisasi oleh HRD/Admin.",
  },
];

const STEPS = [
  { step: "01", title: "Tugas Selesai (DONE)", desc: "Anggota tim menyelesaikan tugas dan menandai status menjadi DONE." },
  { step: "02", title: "Kirim Hasil Kerja", desc: "Karyawan mengirimkan laporan hasil pekerjaan mingguan melalui menu Pekerjaan." },
  { step: "03", title: "Review Checklist", desc: "Manager memberikan nilai 5 dimensi dan menyetujui (APPROVED) hasil kerja." },
  { step: "04", title: "Hitung & Finalisasi KPI", desc: "Sistem menghitung skor KPI mingguan secara proporsional dan menguncinya." },
];

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-white">
      <LandingHeader />

      <section className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-5 px-4 py-12 text-center sm:gap-6 sm:px-6 sm:py-20">
        <ScrollReveal>
          <p className="badge bg-brand-100 text-brand-700">Web Application (SaaS)</p>
        </ScrollReveal>
        <ScrollReveal delay={80}>
          <h1 className="max-w-2xl text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            Kelola proyek dan tugas tim Anda dalam satu platform
          </h1>
        </ScrollReveal>
        <ScrollReveal delay={160}>
          <p className="max-w-xl text-sm text-slate-600 sm:text-base">
            Authentication aman dengan password hashing dan role-based access control,
            plus dashboard statistik: total proyek, total tugas, tugas selesai, dan tugas
            yang sedang dikerjakan.
          </p>
        </ScrollReveal>
        <ScrollReveal delay={240}>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-primary">
              Mulai Gratis
            </Link>
            <Link href="/login" className="btn-secondary">
              Masuk ke Dashboard
            </Link>
          </div>
        </ScrollReveal>
      </section>

      <section id="fitur" className="border-t border-slate-100 bg-slate-50/70 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal>
            <h2 className="text-center text-2xl font-bold text-slate-900">Fitur Utama</h2>
            <p className="mt-2 text-center text-sm text-slate-500">
              Dirancang untuk kolaborasi Admin, Manager, HRD, dan Member
            </p>
          </ScrollReveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {FEATURES.map((f, idx) => (
              <ScrollReveal key={f.title} delay={idx * 100}>
                <div className="card h-full hover:-translate-y-1">
                  <h3 className="text-base font-semibold text-brand-700">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{f.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section id="alur-kerja" className="border-t border-slate-100 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal>
            <h2 className="text-center text-2xl font-bold text-slate-900">Alur Kerja KPI Mingguan</h2>
            <p className="mt-2 text-center text-sm text-slate-500">
              Transparan dari penyelesaian tugas hingga penilaian kinerja
            </p>
          </ScrollReveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, idx) => (
              <ScrollReveal key={s.step} delay={idx * 90}>
                <div className="card h-full hover:-translate-y-1">
                  <span className="badge bg-brand-100 text-brand-700">{s.step}</span>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">{s.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        &copy; {new Date().getFullYear()} PT Kreatif Indonesia
      </footer>
    </main>
  );
}
