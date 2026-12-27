import { NextResponse, type NextRequest } from "next/server";

import { hashPassword } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name || !email || !password) {
    return NextResponse.json(
      { error: "Nama, email, dan password wajib diisi" },
      { status: 400 }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Format email tidak valid" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password minimal 8 karakter" },
      { status: 400 }
    );
  }

  try {
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });
    }

    // Pendaftaran mandiri selalu sebagai MEMBER; role lain dibuat oleh ADMIN.
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password), role: "MEMBER" },
      select: { id: true, name: true, email: true, role: true },
    });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role as "MEMBER",
    });

    const res = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(res, token, req);
    return res;
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

// Set cookie session; flag Secure hanya dikirim bila request lewat HTTPS
// (menghindari cookie hilang saat testing lokal via HTTP).
function setSessionCookie(res: NextResponse, token: string, req?: NextRequest) {
  const isHttps =
    req?.nextUrl.protocol === "https:" ||
    req?.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}
