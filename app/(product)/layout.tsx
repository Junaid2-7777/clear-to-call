import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import ProductNav from "@/components/ProductNav";

/** Product pages (/app, workspaces, guide): light Paper surfaces for reading dense evidence, Night header. */
export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <header className="on-dark sticky top-0 z-30 bg-night/95 text-paper backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Clear to Call home" className="transition-opacity hover:opacity-80">
            <Logo tone="dark" size={26} />
          </Link>
          <ProductNav />
        </div>
        <div aria-hidden className="h-px bg-gradient-to-r from-transparent via-mint/35 to-transparent" />
      </header>
      {/* soft dot texture at the top of every product page */}
      <div aria-hidden className="bg-dots pointer-events-none absolute inset-x-0 top-14 -z-0 h-72 [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
      <main className="relative flex-1">{children}</main>
      <footer className="relative border-t border-rule/80 py-7">
        <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-center text-xs text-secondary sm:px-6">
          <span className="font-medium text-ink">Clear to Call</span>
          <span aria-hidden className="text-rule">•</span>
          <span>Every sample resume is fictional</span>
          <span aria-hidden className="text-rule">•</span>
          <span>Scores are a guide for people, not an automatic decision</span>
        </p>
      </footer>
    </div>
  );
}
