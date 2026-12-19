import Link from "next/link";
import { Logo, Mark } from "@/components/brand/Logo";

const GITHUB = "https://github.com/Junaid2-7777/clear-to-call";

/** Marketing pages: dark, editorial. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="on-dark flex min-h-full flex-1 flex-col bg-night text-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-mint focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-white/5 bg-night/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="Clear to Call home">
            <Logo tone="dark" />
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
            <Link href="/#how" className="hidden rounded-full px-3 py-2 text-sm text-fog hover:text-paper md:inline-flex">
              How it works
            </Link>
            <Link href="/guide" className="hidden rounded-full px-3 py-2 text-sm text-fog hover:text-paper sm:inline-flex">
              Guide
            </Link>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full px-3 py-2 text-sm text-fog hover:text-paper md:inline-flex"
            >
              GitHub ↗
            </a>
            <Link
              href="/app"
              className="ml-1 inline-flex h-10 items-center rounded-full border border-paper/25 px-5 text-sm font-semibold hover:border-paper/60"
            >
              Open the app
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-white/5">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="flex items-center gap-3 text-sm text-fog">
            <Mark size={26} badge={false} />
            <span className="label">Clear to Call · by Junaid</span>
          </span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fog">
            <Link href="/app" className="hover:text-paper">
              Open the app
            </Link>
            <Link href="/guide" className="hover:text-paper">
              How to use it
            </Link>
            <a href={GITHUB} target="_blank" rel="noreferrer" className="hover:text-paper">
              Source code ↗
            </a>
          </nav>
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-10 text-xs text-fog/70 sm:px-8">
          Built for the SuperKreatives Buildathon 2026. Every sample resume is fictional. Screening runs on open-weight
          models through Adaption Labs.
        </p>
      </footer>
    </div>
  );
}
