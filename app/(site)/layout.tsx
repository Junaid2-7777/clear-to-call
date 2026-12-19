import Link from "next/link";
import { Logo, Mark } from "@/components/brand/Logo";

const GITHUB = "https://github.com/Junaid2-7777/clear-to-call";

/** Marketing pages: near-black, editorial, with grain and a floating glass nav. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="on-dark grain relative flex min-h-full flex-1 flex-col overflow-x-clip bg-night text-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-mint focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>

      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full border border-white/[0.08] bg-night/60 pl-4 pr-2 shadow-[0_10px_40px_-15px_rgba(0,0,0,.8)] backdrop-blur-xl backdrop-saturate-150 sm:pl-5">
          <Link href="/" aria-label="Clear to Call home" className="shrink-0">
            <Logo tone="dark" size={26} />
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-1">
            <Link href="/#how" className="hidden rounded-full px-3.5 py-2 text-sm text-fog transition hover:bg-white/[0.05] hover:text-paper md:inline-flex">
              How it works
            </Link>
            <Link href="/#trust" className="hidden rounded-full px-3.5 py-2 text-sm text-fog transition hover:bg-white/[0.05] hover:text-paper md:inline-flex">
              Why trust it
            </Link>
            <Link href="/guide" className="hidden rounded-full px-3.5 py-2 text-sm text-fog transition hover:bg-white/[0.05] hover:text-paper sm:inline-flex">
              Guide
            </Link>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-full px-3.5 py-2 text-sm text-fog transition hover:bg-white/[0.05] hover:text-paper lg:inline-flex"
            >
              GitHub ↗
            </a>
            <Link
              href="/app"
              className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-paper px-4 text-sm font-semibold text-ink transition hover:bg-white sm:px-5"
            >
              Open the app <span aria-hidden>→</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="relative flex-1">
        {children}
      </main>

      <footer className="relative overflow-hidden border-t border-white/[0.06]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-8 pt-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <span className="flex items-center gap-3">
              <Mark size={30} badge={false} />
              <span className="font-display text-lg font-semibold tracking-tight">Clear to Call</span>
            </span>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-fog">
              An AI recruiting agent that tells you who to phone first, with a quote from the resume behind every score.
            </p>
          </div>
          <nav aria-label="Product" className="text-sm">
            <p className="label text-fog/70">Product</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link href="/app" className="text-paper/80 transition hover:text-mint">
                  Open the app
                </Link>
              </li>
              <li>
                <Link href="/guide" className="text-paper/80 transition hover:text-mint">
                  How to use it
                </Link>
              </li>
              <li>
                <Link href="/#how" className="text-paper/80 transition hover:text-mint">
                  How it works
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Project" className="text-sm">
            <p className="label text-fog/70">Project</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a href={GITHUB} target="_blank" rel="noreferrer" className="text-paper/80 transition hover:text-mint">
                  Source code ↗
                </a>
              </li>
              <li>
                <Link href="/#trust" className="text-paper/80 transition hover:text-mint">
                  Fairness & safety
                </Link>
              </li>
              <li>
                <Link href="/#numbers" className="text-paper/80 transition hover:text-mint">
                  How it was tested
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="border-t border-white/[0.06] py-6 text-xs leading-relaxed text-fog/70">
            Built by Junaid for the SuperKreatives Buildathon 2026. Every sample resume is fictional. Screening runs on
            open-weight models through Adaption Labs. Scores guide people; they never make the decision.
          </p>
        </div>
        {/* giant outlined wordmark */}
        <div aria-hidden className="pointer-events-none select-none overflow-hidden">
          <p
            className="display -mb-[0.24em] whitespace-nowrap text-center text-[17.5vw] leading-none text-transparent"
            style={{ WebkitTextStroke: "1px rgb(255 255 255 / 0.09)", backgroundImage: "linear-gradient(180deg, rgb(140 240 184 / .10), transparent 70%)", WebkitBackgroundClip: "text", backgroundClip: "text" }}
          >
            Clear to Call
          </p>
        </div>
      </footer>
    </div>
  );
}
