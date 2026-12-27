# Project Management Platform — PT Kreatif Indonesia

Web Application (SaaS) untuk manajemen proyek dan tugas.

Stack: **Next.js 16 (App Router, Turbopack) + React 19 + TypeScript + Tailwind CSS + Prisma + SQLite (dev)**.

## Fitur

- **Authentication**: register, login, logout; password di-hash dengan bcrypt (cost 12).
- **Session**: JWT (HS256, jose) disimpan di HttpOnly cookie `pm_session`, berlaku 7 hari.
- **Role-Based Access Control**: `ADMIN`, `MANAGER`, `MEMBER` (matriks izin di `src/lib/rbac.ts`).
- **Dashboard statistik**: total proyek, total tugas, tugas selesai, tugas sedang dikerjakan.
- **Task Management (CRUD lengkap)**: buat, lihat, edit, hapus; status `TODO`/`IN_PROGRESS`/`DONE`;
  deadline tugas, prioritas (`LOW`/`MEDIUM`/`HIGH`), dan assign tugas ke anggota proyek.
- **Team Management**: lihat daftar anggota beserta ringkasan tugasnya, tambah anggota baru
  (ADMIN), atur role anggota (ADMIN), hapus anggota (ADMIN), dan lihat tugas setiap anggota.
- **Anggota proyek**: tambah/keluarkan anggota pada proyek (ADMIN atau Manager pemilik proyek).
- **Desain**: palette biru-putih (Tailwind, token warna `brand`).

## Struktur

```
prisma/schema.prisma        # Skema database (User, Project, ProjectMember, Task)
prisma/seed.ts              # Data awal (admin/manager/member + proyek contoh)
src/app/page.tsx            # Landing page
src/app/login|register/     # Halaman auth
src/app/dashboard/          # Dashboard + halaman proyek, tugas, dan tim
src/app/api/auth/*         # register, login, logout, me
src/app/api/stats/         # Statistik dashboard
src/app/api/projects/*     # CRUD proyek (+ [id]/members: kelola anggota proyek)
src/app/api/tasks/*        # CRUD tugas (filter status, proyek, assignee)
src/app/api/users/*        # Team management: list, tambah, atur role, hapus
src/lib/jwt.ts             # Util JWT (aman untuk edge middleware)
src/lib/auth.ts            # Password hashing bcrypt (khusus server Node)
src/lib/rbac.ts            # Role, status, prioritas, dan matriks izin
src/lib/api-auth.ts        # Helper session untuk API routes
src/proxy.ts              # Proteksi rute /dashboard (konvensi Next.js 16)
```

## Menjalankan

```bash
npm install
cp .env.example .env   # isi DATABASE_URL, DIRECT_URL, JWT_SECRET
npm run db:push        # push skema ke PostgreSQL / Neon
npm run db:seed        # data awal (opsional)
npm run dev
```

Buka http://localhost:3000. Untuk menjalankan seed, atur `SEED_PASSWORD` terlebih dahulu (minimal 8 karakter), misalnya:
`SEED_PASSWORD="<password-kuat>" npm run db:seed`
Akun seed yang dibuat: `admin@kreatif.id` (ADMIN) · `manager@kreatif.id` (MANAGER) · `hrd@kreatif.id` (HRD) · `member@kreatif.id` (MEMBER)

## Database (Neon PostgreSQL)

Projek ini menggunakan **Neon Lakebase Postgres** (serverless PostgreSQL).

- `DATABASE_URL` — pooled connection (`-pooler`) untuk query aplikasi
- `DIRECT_URL` — direct connection (tanpa `-pooler`) untuk Prisma migrations

Untuk mendapatkan connection string:
1. Buka [console.neon.tech](https://console.neon.tech)
2. Pilih project → **Connection Details**
3. Salin **Pooled** ke `DATABASE_URL` dan **Direct** ke `DIRECT_URL`

## Produksi (Vercel)

- Ganti `DATABASE_URL` di `.env` ke PostgreSQL dan ubah `provider` di `prisma/schema.prisma`.
- Set `JWT_SECRET` yang panjang dan acak.
- Session JWT tersimpan di HttpOnly cookie `pm_session` (berlaku 7 hari); flag `Secure`
  otomatis aktif saat request datang lewat HTTPS.
- Password tidak pernah dikirim/dikembalikan oleh API; hanya hash bcrypt yang disimpan.
