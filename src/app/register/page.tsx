"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function RegisterPage() {
  const [name,         setName]         = useState("");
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
      res = await fetch("/api/auth/register", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi internet Anda.");
      setLoading(false);
      return;
    }

    // Baca body selalu — baik sukses maupun error
    let data: { user?: unknown; error?: string } = {};
    try { data = await res.json(); } catch { /* body kosong */ }

    if (!res.ok) {
      // 409 = email sudah terdaftar → arahkan ke login
      if (res.status === 409) {
        setError("Email sudah terdaftar. Silakan masuk dengan akun yang ada.");
      } else {
        setError(data.error ?? `Gagal mendaftar (HTTP ${res.status})`);
      }
      setLoading(false);
      return;
    }

    window.location.assign("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-50 px-4">
      <div className="w-full max-w-md">

        <div className="mb-6 text-center">
          <Link href="/" className="text-sm font-medium text-brand-600 hover:underline">
            ← PT Kreatif Indonesia
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Buat Akun Baru</h1>
          <p className="text-sm text-slate-500">
            Akun baru otomatis terdaftar sebagai Member.
            Admin atau HRD yang membuat akun dengan role lebih tinggi.
          </p>
        </div>

        {/* Info akun seed — tampilkan di development */}
        <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-xs text-brand-700">
          <p className="font-semibold">Akun yang sudah ada:</p>
          <p>admin@kreatif.id · manager@kreatif.id · hrd@kreatif.id · member@kreatif.id</p>
          <p className="mt-1">Password semua: <span className="font-mono font-bold">password123</span></p>
          <p className="mt-1">
            Punya akun?{" "}
            <Link href="/login" className="font-semibold underline">
              Masuk di sini
            </Link>
          </p>
        </div>

        <form onSubmit={onSubmit} className="card space-y-4">
          <div>
            <label className="label" htmlFor="name">Nama Lengkap</label>
            <input
              id="name" type="text" required
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Anda"
            />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email" type="email" required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.id"
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password <span className="text-slate-400">(minimal 8 karakter)</span>
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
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
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
              {error.includes("sudah terdaftar") && (
                <span>
                  {" "}
                  <Link href="/login" className="font-semibold underline">
                    Masuk sekarang
                  </Link>
                </span>
              )}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Memproses..." : "Daftar"}
          </button>
          <p className="text-center text-sm text-slate-600">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-medium text-brand-600 hover:underline">
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
