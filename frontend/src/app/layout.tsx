import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Easy PyMEs App Control — Monitor de Servicios IT",
  description: "Panel de monitoreo interno para servidores Windows, Linux, Docker y redes",
  icons: { icon: "/app-control-icon.png", apple: "/app-control-icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slatex-100 text-slate-900">{children}</body>
    </html>
  );
}
