import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

/** Product pages (/app, workspaces, guide): light Paper surfaces for reading dense evidence, Night header. */
export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="on-dark sticky top-0 z-30 bg-night text-paper">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Clear to Call home">
            <Logo tone="dark" size={26} />
          </Link>
          <nav aria-label="App" className="flex items-center gap-1 text-sm">
            <Link href="/app" className="rounded-full px-3 py-1.5 text-fog hover:bg-white/5 hover:text-paper">
              My jobs
            </Link>
            <Link href="/guide" className="rounded-full px-3 py-1.5 text-fog hover:bg-white/5 hover:text-paper">
              <span aria-hidden>?</span> How to use
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-rule py-6 text-center text-xs text-secondary">
        Clear to Call · Every sample resume is fictional · Scores are a guide for people, not an automatic decision
      </footer>
    </div>
  );
}
