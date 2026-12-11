import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady — Evidence-Locked Project Brief Builder",
  description:
    "Turn messy client requests into verified project briefs. Every fact cites an exact quote; unresolved details stay To be confirmed.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-amber-200/70 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
