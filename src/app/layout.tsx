import type { Metadata } from "next";

import { BackToTop } from "@/components/BackToTop";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Management Platform — PT Kreatif Indonesia",
  description: "Platform manajemen proyek dan tugas berbasis web (SaaS).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <BackToTop />
      </body>
    </html>
  );
}
