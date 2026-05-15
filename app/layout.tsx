import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoLex AI — Environmental Law Analyzer",
  description:
    "RAG-powered compliance intelligence for environmental regulations.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-ink-950 text-emerald-50 antialiased">
        {children}
      </body>
    </html>
  );
}
