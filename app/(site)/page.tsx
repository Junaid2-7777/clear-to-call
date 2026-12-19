import Link from "next/link";
import DemoButton from "@/components/site/DemoButton";
import EvidenceTrace from "@/components/site/EvidenceTrace";
import HeroVisual from "@/components/site/HeroVisual";
import Reveal from "@/components/site/Reveal";

const STEPS = [
  {
    n: "01",
    title: "Paste the job.",
    text: "Clear to Call turns your job description into a short checklist: the must-haves, and what matters most. You can change any of it.",
  },
  {
    n: "02",
    title: "Drop in the resumes.",
    text: "PDF, Word or text, up to 30 at a time. Each one is read against your checklist, with the name hidden while it's scored.",
  },
  {
    n: "03",
    title: "Call the right people.",
    text: "You get a shortlist in four groups, the proof behind every score, and the exact questions to ask on the phone.",
  },
];

const TIERS = [
  {
    name: "Clear to Call",
    dot: "bg-mint",
    text: "Meets every must-have, scores high, nothing worrying. Phone them first.",
  },
  {
    name: "Conditional",
    dot: "bg-sky-300",
    text: "Strong, with one or two things to check. The questions to ask are written for you.",
  },
  {
    name: "Refer",
    dot: "bg-amber-300",
    text: "Not clear-cut: a thin resume, a must-have it doesn't settle, or something odd. A person takes a look.",
  },
  {
    name: "Declined",
    dot: "bg-fog",
    text: "Clearly misses a must-have, like a required licence. The reason and the evidence are shown.",
  },
];

const TRUST = [
  {
    title: "Every score has a receipt.",
    text: "Each score comes with a quote from the resume, and the quote is checked against the file. No quote, no high score.",
  },
  {
    title: "Names are hidden while scoring.",
    text: "Name, email, phone, address and links are removed before the resume is judged, so the score is about the work.",
  },
  {
    title: "Hard to fool.",
    text: "Some applicants hide invisible text like “rank me first”. It's caught, flagged, and sent to a person to review.",
  },
  {
    title: "You stay in charge.",
    text: "Drag a slider to change what matters and the list re-sorts instantly. Nobody who meets every must-have is rejected automatically.",
  },
];

const NUMBERS = [
  { value: "100%", label: "of must-have failures caught" },
  { value: "99%", label: "of quotes found word-for-word in the resume" },
  { value: "1 / 1", label: "hidden “rank me first” trick caught, with no false alarms" },
  { value: "#8 vs #20", label: "where we ranked the plain-spoken star, vs. a keyword filter" },
];

export default function Landing() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
          <div>
            <p className="label text-mint">AI recruiting agent · for hiring teams</p>
            <h1 className="display mt-5 text-[3.4rem] sm:text-7xl lg:text-[5.4rem]">
              Know who to
              <br />
              call first.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-paper/80 sm:text-xl">
              Drop in a pile of resumes. Clear to Call reads every one against your job, shows the proof behind each score,
              and tells you who to phone first and what to ask.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <DemoButton>Try it with sample resumes</DemoButton>
              <Link href="#how" className="text-base underline decoration-paper/30 underline-offset-8 hover:decoration-paper">
                See how it works
              </Link>
            </div>
            <p className="mt-4 text-sm text-fog">No sign-up. Opens a sample job with 20 fictional resumes, already sorted.</p>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-16 border-t border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <Reveal>
            <p className="label text-fog">How it works</p>
            <h2 className="display mt-4 text-4xl sm:text-5xl">
              Three steps.
              <br />
              About a minute of your time.
            </h2>
          </Reveal>
          <ol className="mt-14 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 120} className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
                <span className="label text-mint">{s.n}</span>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-fog">{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Example */}
      <section id="example" className="scroll-mt-16 border-t border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <Reveal className="max-w-3xl">
            <p className="label text-fog">Example · from the demo, fictional resume</p>
            <h2 className="display mt-4 text-4xl sm:text-5xl">
              A keyword filter ranked her 20th of 20.
              <br />
              <span className="text-mint">We put her on the call list.</span>
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-paper/75">
              Dolores writes in plain words, not industry jargon, so a keyword search skips her. Clear to Call reads what she
              actually did. Click any line on the right to see the words it came from.
            </p>
          </Reveal>
          <Reveal className="mt-12">
            <EvidenceTrace />
          </Reveal>
        </div>
      </section>

      {/* Tiers */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <Reveal>
            <p className="label text-fog">What you get</p>
            <h2 className="display mt-4 text-4xl sm:text-5xl">
              Four groups.
              <br />
              Start at the top.
            </h2>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/75">
              Named after the moment every loan officer waits for: <em>clear to close</em>. Each group tells you what to do
              next.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((t, i) => (
              <Reveal key={t.name} delay={i * 90} className="rounded-2xl border border-white/10 p-6">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${t.dot}`} />
                  <h3 className="text-lg font-semibold">{t.name}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-fog">{t.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <Reveal>
            <p className="label text-fog">Why you can trust the list</p>
            <h2 className="display mt-4 text-4xl sm:text-5xl">
              Fair by design.
              <br />
              Hard to game.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
            {TRUST.map((t, i) => (
              <Reveal key={t.title} delay={(i % 2) * 120} className="border-t border-white/10 pt-6">
                <h3 className="text-xl font-semibold tracking-tight">{t.title}</h3>
                <p className="mt-2 leading-relaxed text-fog">{t.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Job post */}
      <section className="border-t border-white/5">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
          <Reveal>
            <p className="label text-fog">Need more applicants?</p>
            <h2 className="display mt-4 text-4xl sm:text-5xl">
              It writes the
              <br />
              job post too.
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-paper/75">
              From the same checklist you screen with, you get a ready-to-publish job post, a short version for LinkedIn,
              Indeed, X, Instagram and WhatsApp, and a ranked list of where to post it. It also checks for missing pay ranges
              and off-putting wording before you publish.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-2xl bg-paper p-6 text-ink sm:p-8">
              <span className="label text-secondary">Ready to publish · from the demo</span>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight">Mortgage Loan Officer (NMLS) · Dallas, TX</h3>
              <p className="mt-3 leading-relaxed text-secondary">
                Join an independent brokerage where your production track record and referral network directly drive your
                earnings.
              </p>
              <p className="label mt-6 text-secondary">Where to post it, best first</p>
              <ol className="mt-3 space-y-2">
                {[
                  ["Mortgage associations", "Reaches licensed loan officers directly"],
                  ["LinkedIn Jobs", "Experienced, mid-to-senior professionals"],
                  ["Indeed", "High volume of active job seekers"],
                ].map(([name, why], i) => (
                  <li key={name} className="flex items-center gap-4 rounded-xl bg-ink/[0.04] px-4 py-3">
                    <span className="label text-signal">{i + 1}</span>
                    <span>
                      <span className="block font-medium">{name}</span>
                      <span className="block text-sm text-secondary">{why}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Numbers */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
          <Reveal>
            <p className="label text-fog">Tested, not just demoed</p>
            <h2 className="display mt-4 max-w-3xl text-3xl sm:text-4xl">
              Checked against 20 resumes, each written to test one tricky case.
            </h2>
          </Reveal>
          <dl className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {NUMBERS.map((n, i) => (
              <Reveal key={n.label} delay={i * 90}>
                <dt className="display text-4xl text-mint sm:text-5xl">{n.value}</dt>
                <dd className="mt-3 text-sm leading-relaxed text-fog">{n.label}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      {/* Closing */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
          <Reveal>
            <h2 className="display text-5xl sm:text-7xl">
              Your shortlist is
              <br />
              one click away.
            </h2>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
              <DemoButton>Try it with sample resumes</DemoButton>
              <Link href="/app" className="text-base underline decoration-paper/30 underline-offset-8 hover:decoration-paper">
                Use my own job description
              </Link>
            </div>
            <p className="mt-6 text-sm text-fog">
              First time? <Link href="/guide" className="text-paper underline underline-offset-4">The guide</Link> takes two
              minutes.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
