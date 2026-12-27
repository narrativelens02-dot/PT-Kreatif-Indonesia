"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Me {
  user: { id: number; name: string; email: string; role: string };
}

const NAV = [
  { href: "/dashboard",          label: "Dashboard" },
  { href: "/dashboard/projects", label: "Proyek"    },
  { href: "/dashboard/tasks",    label: "Tugas"     },
  { href: "/dashboard/submissions", label: "Pekerjaan" },
  { href: "/dashboard/kpi",      label: "KPI"       },
  { href: "/dashboard/reports",  label: "Laporan"   },
  { href: "/dashboard/team",     label: "Tim"       },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<Me["user"] | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Me | null) => setMe(data?.user ?? null));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <Link href="/dashboard" className="text-lg font-bold text-brand-700">
            PM Platform
          </Link>

          <nav className="flex gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname === item.href
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {me && (
              <span className="text-sm text-slate-600">
                {me.name} <span className="badge bg-brand-100 text-brand-700">{me.role}</span>
              </span>
            )}
            <button onClick={logout} className="btn-secondary">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
