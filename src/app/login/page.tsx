"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function sanitizeRedirect(rawFrom: string | null): string {
  if (!rawFrom || !rawFrom.startsWith("/") || rawFrom.startsWith("//")) {
    return "/dashboard";
  }
  return rawFrom;
}

function LoginForm() {
  const params  = useSearchParams();
  const rawFrom = params.get("from");
  const from    = sanitizeRedirect(rawFrom);

  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState<string | null>(null);
  const [loading,      setLoading]      = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    let res: Response;
    try {
      res = await fetch("/api/auth/login", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: email.trim(), password }),
      });
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi internet Anda.");
      setLoading(false);
      return;
    }

    let data: { user?: unknown; error?: string } = {};
    try { data = await res.json(); } catch { /* body kosong */ }

    if (!res.ok) {
      setError(data.error ?? `Gagal masuk (HTTP ${res.status})`);
      setLoading(false);
      return;
    }

    window.location.assign(from);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-50 px-4 py-8">
      <div className="w-full max-w-md space-y-5">

        <div className="text-center">
          <Link href="/" className="text-sm font-medium text-brand-600 hover:underline">
            ← PT Kreatif Indonesia
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Selamat Datang Kembali</h1>
          <p className="text-sm text-slate-500">Masuk untuk mengelola proyek Anda</p>
        </div>

        {rawFrom && (
          <p className="rounded-lg border border-brand-200 bg-white px-3 py-2 text-center text-xs text-brand-700">
            Silakan masuk untuk melanjutkan ke halaman yang diminta.
          </p>
        )}

        <form onSubmit={onSubmit} className="card space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email" type="email" required autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.id"
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                className="input pr-20"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-slate-500 hover:text-brand-700"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? "Sembunyi" : "Lihat"}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Memproses..." : "Masuk"}
          </button>
          <p className="text-center text-sm text-slate-600">
            Belum punya akun?{" "}
            <Link href="/register" className="font-medium text-brand-600 hover:underline">
              Daftar di sini
            </Link>
          </p>
        </form>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-brand-50 text-sm text-slate-500">
          Memuat halaman login...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
