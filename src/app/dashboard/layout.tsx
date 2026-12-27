"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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
  const [me, setMe]               = useState<Me["user"] | null>(null);
  const [scrolled, setScrolled]   = useState(false);
  const [moreOpen, setMoreOpen]   = useState(false);
  const [userOpen, setUserOpen]   = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 20);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (moreRef.current && !moreRef.current.contains(target)) setMoreOpen(false);
      if (userRef.current && !userRef.current.contains(target)) setUserOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setUserOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  const nav = me ? (NAV_BY_ROLE[me.role] ?? NAV_BY_ROLE.MEMBER) : [];
  const primaryNav = nav.slice(0, 4);
  const extraNav = nav.slice(4);
  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
  const extraActive = extraNav.some((item) => isActive(item.href));

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className={`sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-all duration-300 ${
          scrolled ? "shadow-md" : "shadow-sm"
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 transition-all duration-300 ${
            scrolled ? "py-2" : "py-3.5"
          }`}
        >
          <Link
            href="/dashboard"
            className={`font-bold text-brand-700 shrink-0 transition-all duration-300 hover:text-brand-800 ${
              scrolled ? "text-base" : "text-lg"
            }`}
          >
            PT Kreatif Indonesia
          </Link>

          <nav className="flex flex-wrap items-center gap-1">
            {primaryNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                  isActive(item.href)
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                {item.label}
              </Link>
            ))}

            {extraNav.length > 0 && (
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((prev) => !prev)}
                  aria-expanded={moreOpen}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                    extraActive
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                  }`}
                >
                  Lainnya
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className={`h-4 w-4 transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {moreOpen && (
                  <div className="absolute left-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    {extraNav.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className={`block rounded-lg px-3 py-2 text-sm transition ${
                          isActive(item.href)
                            ? "bg-brand-50 font-semibold text-brand-700"
                            : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                        }`}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="relative shrink-0" ref={userRef}>
            <button
              type="button"
              onClick={() => setUserOpen((prev) => !prev)}
              aria-expanded={userOpen}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 transition-all duration-200 hover:border-brand-200 hover:bg-brand-50/50"
            >
              {me ? (
                <>
                  <span className="max-w-32 truncate font-medium">{me.name}</span>
                  <span className={`badge ${ROLE_BADGE[me.role] ?? "bg-slate-100 text-slate-600"}`}>
                    {me.role}
                  </span>
                </>
              ) : (
                <span className="text-slate-400">Akun</span>
              )}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${userOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {userOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                {me && (
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{me.name}</p>
                    <p className="truncate text-xs text-slate-500">{me.email}</p>
                  </div>
                )}
                <div className="pt-1">
                  <Link
                    href="/dashboard"
                    onClick={() => setUserOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
                  >
                    Ringkasan Dashboard
                  </Link>
                  <Link
                    href="/dashboard/kpi"
                    onClick={() => setUserOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
                  >
                    Skor KPI
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="mt-1 block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
