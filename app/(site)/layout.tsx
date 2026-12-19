import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ArrowRight, ArrowUp, ArrowUpRight } from "@/components/icons";
import Silk from "@/components/site/Silk";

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

      <footer className="relative isolate min-h-[25cqw] overflow-hidden border-t border-white/[0.08] [container-type:inline-size]">
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          {/* Top: statement + links */}
          <div className="grid gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="label text-white/40">Clear to Call</p>
              <p className="display mt-5 max-w-md text-3xl sm:text-4xl">Fewer resumes to read. Better calls to make.</p>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/55">
                An AI recruiting agent that tells you who to phone first, with a quote from the resume behind every score.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-[1fr_1fr_auto]">
              <nav aria-label="Product" className="text-sm">
                <p className="label text-white/40">Product</p>
                <ul className="mt-5 space-y-3.5">
                  {[
                    ["/app", "Open the app"],
                    ["/guide", "How to use it"],
                    ["/#how", "How it works"],
                  ].map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} className="group inline-flex items-center whitespace-nowrap text-white/75 transition hover:text-white">
                        <span className="h-px w-0 bg-burgundy-bright transition-all duration-300 group-hover:mr-2 group-hover:w-3" aria-hidden />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <nav aria-label="Project" className="text-sm">
                <p className="label text-white/40">Project</p>
                <ul className="mt-5 space-y-3.5">
                  <li>
                    <a
                      href={GITHUB}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center whitespace-nowrap text-white/75 transition hover:text-white"
                    >
                      <span className="h-px w-0 bg-burgundy-bright transition-all duration-300 group-hover:mr-2 group-hover:w-3" aria-hidden />
                      Source code <ArrowUpRight size={13} className="ml-1" />
                    </a>
                  </li>
                  {[
                    ["/#trust", "Fairness & safety"],
                    ["/#numbers", "How it was tested"],
                  ].map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} className="group inline-flex items-center whitespace-nowrap text-white/75 transition hover:text-white">
                        <span className="h-px w-0 bg-burgundy-bright transition-all duration-300 group-hover:mr-2 group-hover:w-3" aria-hidden />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <a
                href="#main"
                className="group col-span-2 inline-flex items-center gap-3 self-start text-sm text-white/75 transition hover:text-white sm:col-span-1 sm:flex-col sm:items-end"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full border border-white/15 transition duration-300 group-hover:-translate-y-0.5 group-hover:border-white/40">
                  <ArrowUp size={16} />
                </span>
                Back to top
              </a>
            </div>
          </div>

          {/* Bottom bar (sits over the wordmark) */}
          <div className="flex flex-col gap-3 border-t border-white/[0.08] pb-10 pt-8 text-xs leading-relaxed text-white/45 md:flex-row md:items-start md:justify-between md:gap-10">
            <p className="shrink-0 text-white/60">© 2026 Clear to Call · Built by Junaid for the SuperKreatives Buildathon</p>
            <p className="max-w-xl md:text-right">
              Every sample resume is fictional. Screening runs on open-weight models through Adaption Labs. Scores guide
              people; they never make the decision.
            </p>
          </div>
        </div>

        {/*
          Background wordmark, edge to edge, behind all the footer text. A black layer with near-black letters is
          multiplied over the silk shader, so only a faint sheen moves through the type; it fades out toward the top.
          The footer's min-height keeps it taller than the wordmark, so the letters are never cut off.
        */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 isolate select-none [mask-image:linear-gradient(to_bottom,rgba(0,0,0,.25)_0%,#000_65%)]"
        >
          <Silk className="absolute inset-[2px] -z-10" angle={-0.35} scale={1.2} speed={0.1} />
          <p className="display whitespace-nowrap bg-black px-[2cqw] pb-[1.6cqw] pt-[3cqw] text-center text-[17.6cqw] leading-[1.05] text-[#5a5a5a] mix-blend-multiply">
            Clear to Call
          </p>
        </div>
      </footer>
    </div>
  );
}
