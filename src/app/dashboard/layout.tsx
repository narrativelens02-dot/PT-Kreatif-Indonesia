"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Me {
  user: { id: number; name: string; email: string; role: string };
}

// Navigasi disesuaikan per role
const NAV_BY_ROLE: Record<string, { href: string; label: string }[]> = {
  ADMIN: [
    { href: "/dashboard",             label: "Dashboard"  },
    { href: "/dashboard/projects",    label: "Proyek"     },
    { href: "/dashboard/tasks",       label: "Tugas"      },
    { href: "/dashboard/submissions", label: "Pekerjaan"  },
    { href: "/dashboard/kpi",         label: "KPI"        },
    { href: "/dashboard/reports",     label: "Laporan"    },
    { href: "/dashboard/team",        label: "Tim"        },
  ],
  MANAGER: [
    { href: "/dashboard",             label: "Dashboard"  },
    { href: "/dashboard/projects",    label: "Proyek"     },
    { href: "/dashboard/tasks",       label: "Tugas"      },
    { href: "/dashboard/submissions", label: "Review"     },
    { href: "/dashboard/kpi",         label: "KPI"        },
    { href: "/dashboard/reports",     label: "Laporan"    },
    { href: "/dashboard/team",        label: "Tim"        },
  ],
  HRD: [
    { href: "/dashboard",             label: "Dashboard"  },
    { href: "/dashboard/kpi",         label: "KPI"        },
    { href: "/dashboard/reports",     label: "Laporan"    },
    { href: "/dashboard/team",        label: "Tim"        },
  ],
  MEMBER: [
    { href: "/dashboard",             label: "Dashboard"  },
    { href: "/dashboard/tasks",       label: "Tugas Saya" },
    { href: "/dashboard/submissions", label: "Pekerjaan"  },
    { href: "/dashboard/kpi",         label: "KPI Saya"   },
  ],
};

const ROLE_BADGE: Record<string, string> = {
  ADMIN:   "bg-red-100 text-red-700",
  MANAGER: "bg-purple-100 text-purple-700",
  HRD:     "bg-brand-100 text-brand-700",
  MEMBER:  "bg-emerald-100 text-emerald-700",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<Me["user"] | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data: Me | null) => {
        if (data?.user) setMe(data.user);
      })
      .catch(() => setMe(null));
  }, [router]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = me ? (NAV_BY_ROLE[me.role] ?? NAV_BY_ROLE.MEMBER) : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="text-lg font-bold text-brand-700 shrink-0">
            PT Kreatif Indonesia
          </Link>

          <nav className="flex flex-wrap gap-1">
            {nav.map((item) => {
              const active = pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-brand-600 text-white"
                      : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {me && (
              <span className="text-sm text-slate-700">
                {me.name}{" "}
                <span className={`badge ${ROLE_BADGE[me.role] ?? "bg-slate-100 text-slate-600"}`}>
                  {me.role}
                </span>
              </span>
            )}
            <button onClick={logout} className="btn-secondary text-sm">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
