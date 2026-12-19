import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Clear to Call — know who to call first, and why",
  description:
    "An AI recruiting agent that screens resumes against a role, ranks them into tiers and backs every reason with verified quotes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-black/5 bg-white/80 backdrop-blur sticky top-0 z-30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid place-items-center h-7 w-7 rounded-lg bg-brand text-white text-sm">✓</span>
              Clear to Call
            </Link>
            <span className="hidden sm:block text-xs text-slate-500">Know who to call first, and why.</span>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="py-6 text-center text-xs text-slate-400">
          Built for the SuperKreatives Buildathon · All sample resumes are fictional.
        </footer>
      </body>
    </html>
  );
}
