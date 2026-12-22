import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FisikaLab: Usaha & Energi | Pembelajaran Literasi Sains SMA Kelas X",
  description:
    "Website pembelajaran Fisika SMA Kelas X (Fase E) materi Usaha dan Energi berbasis gamifikasi penguasaan dan Chatbot AI Socratic untuk melatih literasi sains.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen font-sans antialiased bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {children}
      </body>
    </html>
  );
}
