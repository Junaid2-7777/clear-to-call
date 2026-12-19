import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ArrowRight, ArrowUpRight } from "@/components/icons";

const GITHUB = "https://github.com/Junaid2-7777/clear-to-call";

/** Marketing pages: black, white and burgundy, with silk as the only ornament. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-dark on-dark relative flex min-h-full flex-1 flex-col overflow-x-clip bg-black text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black"
      >
        Skip to content
      </a>

      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-black/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="Clear to Call home" className="shrink-0">
            <Logo tone="dark" size={26} />
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
            <Link href="/#how" className="hidden px-3 py-2 text-sm text-white/65 transition hover:text-white md:inline-flex">
              How it works
            </Link>
            <Link href="/#trust" className="hidden px-3 py-2 text-sm text-white/65 transition hover:text-white md:inline-flex">
              Fairness
            </Link>
            <Link href="/guide" className="hidden px-3 py-2 text-sm text-white/65 transition hover:text-white sm:inline-flex">
              Guide
            </Link>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 px-3 py-2 text-sm text-white/65 transition hover:text-white lg:inline-flex"
            >
              GitHub <ArrowUpRight size={13} />
            </a>
            <Link
              href="/app"
              className="ml-2 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/85 sm:px-5"
            >
              Open the app
              <ArrowRight size={15} />
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="relative flex-1">
        {children}
      </main>

      <footer className="relative border-t border-white/[0.08]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo tone="dark" size={28} />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              An AI recruiting agent that tells you who to phone first, with a quote from the resume behind every score.
            </p>
          </div>
          <nav aria-label="Product" className="text-sm">
            <p className="label text-white/40">Product</p>
            <ul className="mt-4 space-y-3">
              <li>
                <Link href="/app" className="text-white/75 transition hover:text-white">
                  Open the app
                </Link>
              </li>
              <li>
                <Link href="/guide" className="text-white/75 transition hover:text-white">
                  How to use it
                </Link>
              </li>
              <li>
                <Link href="/#how" className="text-white/75 transition hover:text-white">
                  How it works
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Project" className="text-sm">
            <p className="label text-white/40">Project</p>
            <ul className="mt-4 space-y-3">
              <li>
                <a href={GITHUB} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-white/75 transition hover:text-white">
                  Source code <ArrowUpRight size={13} />
                </a>
              </li>
              <li>
                <Link href="/#trust" className="text-white/75 transition hover:text-white">
                  Fairness &amp; safety
                </Link>
              </li>
              <li>
                <Link href="/#numbers" className="text-white/75 transition hover:text-white">
                  How it was tested
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="border-t border-white/[0.08] py-7 text-xs leading-relaxed text-white/45">
            Built by Junaid for the SuperKreatives Buildathon 2026. Every sample resume is fictional. Screening runs on
            open-weight models through Adaption Labs. Scores guide people; they never make the decision.
          </p>
        </div>
      </footer>
    </div>
  );
}
