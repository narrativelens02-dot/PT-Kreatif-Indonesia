import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-lg font-bold text-brand-700">
            PT Kreatif Indonesia<span className="text-slate-400"> / PM Platform</span>
          </span>
          <nav className="flex gap-3">
            <Link href="/login" className="btn-secondary">
              Masuk
            </Link>
            <Link href="/register" className="btn-primary">
              Daftar
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto flex max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-6 py-20 text-center">
        <p className="badge bg-brand-100 text-brand-700">Web Application (SaaS)</p>
        <h1 className="max-w-2xl text-4xl font-bold text-slate-900">
          Kelola proyek dan tugas tim Anda dalam satu platform
        </h1>
        <p className="max-w-xl text-slate-600">
          Authentication aman dengan password hashing dan role-based access control,
          plus dashboard statistik: total proyek, total tugas, tugas selesai, dan tugas
          yang sedang dikerjakan.
        </p>
        <div className="flex gap-3">
          <Link href="/register" className="btn-primary">
            Mulai Gratis
          </Link>
          <Link href="/login" className="btn-secondary">
            Masuk ke Dashboard
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        &copy; {new Date().getFullYear()} PT Kreatif Indonesia
      </footer>
    </main>
  );
}
