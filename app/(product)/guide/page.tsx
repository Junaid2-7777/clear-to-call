import type { Metadata } from "next";
import Link from "next/link";
import DemoButton from "@/components/site/DemoButton";
import { ScoreRing, TierChip } from "@/components/ui";
import type { Tier } from "@/lib/types";

export const metadata: Metadata = {
  title: "How to use it",
  description: "A two-minute guide to screening resumes with Clear to Call.",
};

const TOC = [
  ["start", "Start"],
  ["checklist", "Check what we look for"],
  ["resumes", "Add resumes"],
  ["shortlist", "Read the shortlist"],
  ["candidate", "Open a candidate"],
  ["tune", "Change what matters"],
  ["post", "Write the job post"],
  ["faq", "Questions"],
] as const;

const TIERS: { tier: Tier; what: string; next: string }[] = [
  { tier: "clear", what: "Meets every must-have, scores 75 or more, nothing worrying.", next: "Phone them first." },
  { tier: "conditional", what: "Strong (60 or more), with one or two things to confirm.", next: "Call, and ask the questions shown." },
  { tier: "refer", what: "Unclear: a thin resume, a must-have it can't settle, or something odd.", next: "Have a person read it." },
  { tier: "declined", what: "Clearly misses a must-have, like a required licence.", next: "Check the reason if you like; it's shown." },
];

function Step({
  id,
  n,
  title,
  children,
  aside,
}: {
  id: string;
  n: number;
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-rule py-12 first:border-t-0 first:pt-0">
      <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,360px)]">
        <div>
          <p className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-signal font-mono text-xs text-paper shadow-[0_6px_16px_-6px_rgba(16,115,79,.8)]">
              {String(n).padStart(2, "0")}
            </span>
            <span className="label text-signal">Step {n}</span>
          </p>
          <h2 className="display mt-4 text-3xl sm:text-4xl">{title}</h2>
          <div className="mt-4 space-y-3 text-[17px] leading-relaxed text-ink/85">{children}</div>
        </div>
        {aside && <div className="lg:pt-8">{aside}</div>}
      </div>
    </section>
  );
}

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <figure className="lift rounded-[20px] border border-rule/80 bg-white p-5 transition duration-500 hover:-translate-y-1 lg:rotate-[0.6deg] lg:hover:rotate-0">
      <figcaption className="label mb-3 text-secondary">{label}</figcaption>
      {children}
    </figure>
  );
}

export default function Guide() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-3xl">
        <p className="label inline-flex items-center gap-2 text-signal">
          <span className="h-px w-6 bg-signal/50" aria-hidden />
          Guide · 2 minutes
        </p>
        <h1 className="display mt-4 text-[2.6rem] sm:text-6xl">
          How to use <span className="serif-i text-signal">Clear to Call</span>
        </h1>
        <p className="mt-4 text-lg text-secondary">
          Seven short steps, from a job description to knowing who to phone. You don&apos;t need an account, and the sample
          job lets you try every step without uploading anything.
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[200px_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-24 space-y-1 text-sm">
            {TOC.map(([id, label], i) => (
              <li key={id}>
                <a href={`#${id}`} className="flex gap-2 rounded-xl px-2.5 py-1.5 text-secondary transition hover:bg-wash hover:text-ink">
                  <span className="w-4 tabular-nums text-secondary/60">{id === "faq" ? "?" : i + 1}</span>
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          <Step
            id="start"
            n={1}
            title="Start with the sample, or your own job"
            aside={
              <Frame label="On the start page">
                <div className="space-y-2 text-sm">
                  <div className="on-dark rounded-xl bg-night px-4 py-3 text-paper">
                    <b>See it working</b>
                    <span className="block text-fog">20 sample resumes, already sorted</span>
                  </div>
                  <div className="rounded-xl border border-rule px-4 py-3">
                    <b>Screen for my own job</b>
                    <span className="block text-secondary">Paste a job description</span>
                  </div>
                </div>
              </Frame>
            }
          >
            <p>
              Go to <Link href="/app" className="font-medium text-signal underline underline-offset-4">My jobs</Link>. You have
              two choices:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <b>See it working</b> opens a mortgage loan officer job with 20 fictional resumes already sorted. It&apos;s your
                own copy, so click anything.
              </li>
              <li>
                <b>Screen for my own job</b>: paste a job description (or pick an example) and click{" "}
                <b>Create my checklist</b>. It takes about 20 seconds.
              </li>
            </ul>
            <p className="text-secondary">
              Jobs you open are remembered in this browser, under “Pick up where you left off”.
            </p>
          </Step>

          <Step
            id="checklist"
            n={2}
            title="Check what we look for"
            aside={
              <Frame label="The “What we look for” tab">
                <p className="text-xs font-semibold text-secondary">MUST-HAVES</p>
                <ul className="mt-1 space-y-1 text-sm">
                  <li>✓ Active NMLS license</li>
                  <li>✓ 5+ years originating mortgages</li>
                </ul>
                <p className="mt-3 text-xs font-semibold text-secondary">SCORED 0 TO 5</p>
                <div className="mt-1 space-y-1.5 text-sm">
                  {[
                    ["Production track record", 30],
                    ["Referral relationships", 23],
                    ["Borrower communication", 17],
                  ].map(([l, w]) => (
                    <div key={l}>
                      <div className="flex justify-between">
                        <span>{l}</span>
                        <span className="text-secondary">{w}%</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-ink/5">
                        <div className="h-1.5 rounded-full bg-signal" style={{ width: `${Number(w) * 2.5}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Frame>
            }
          >
            <p>Your job description becomes a short checklist. It has two parts:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <b>Must-haves</b>: the few things a person can&apos;t do the job without, like a licence. Missing one is the
                only way someone is declined.
              </li>
              <li>
                <b>Things we score</b>: skills and experience, each scored 0 to 5, with a weight for how much it matters.
              </li>
            </ul>
            <p>
              Change any wording or weight, then click <b>Save changes</b>. If you already have resumes in, they&apos;re re-checked
              against the new checklist.
            </p>
          </Step>

          <Step
            id="resumes"
            n={3}
            title="Add resumes"
            aside={
              <Frame label="The drop box">
                <div className="rounded-xl border-2 border-dashed border-signal/30 bg-wash/50 px-4 py-6 text-center text-sm">
                  <b className="text-signal">+ Add resumes</b>
                  <span className="block text-secondary">drop PDF / DOCX here</span>
                </div>
              </Frame>
            }
          >
            <p>
              On the <b>Shortlist</b> tab, drag files into the box, or click it to choose them. PDF, Word (.docx) and text
              files work, up to 30 at a time.
            </p>
            <p>
              Each resume takes about 20 to 30 seconds, four at a time, so a batch of 20 is ready in about two minutes.
              People appear in the list as soon as they&apos;re done.
            </p>
            <p className="text-secondary">
              Names, emails, phone numbers and addresses are hidden from the AI while it scores, so the score is about the
              work, not the person.
            </p>
          </Step>

          <Step
            id="shortlist"
            n={4}
            title="Read the shortlist"
            aside={
              <Frame label="One row of the list">
                <div className="flex items-center gap-3">
                  <ScoreRing score={68} tier="conditional" />
                  <div className="min-w-0 text-sm">
                    <b>Dolores Washington</b>
                    <span className="mt-1 block">
                      <span className="inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-800">
                        💎 Hidden gem · keyword filter: #20
                      </span>
                    </span>
                  </div>
                </div>
              </Frame>
            }
          >
            <p>Everyone lands in one of four groups. Start at the top and work down.</p>
            <div className="overflow-hidden rounded-2xl border border-rule bg-white">
              {TIERS.map((t) => (
                <div key={t.tier} className="grid gap-1 border-t border-rule px-4 py-3 first:border-t-0 sm:grid-cols-[150px_1fr]">
                  <div>
                    <TierChip tier={t.tier} />
                  </div>
                  <div className="text-[15px]">
                    {t.what} <b>{t.next}</b>
                  </div>
                </div>
              ))}
            </div>
            <p>Some people also get a badge:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <b>💎 Hidden gem</b>: strong on the evidence, but a keyword filter would have buried them. Worth a look.
              </li>
              <li>
                <b>⚠ Buzzword risk</b>: lots of the right words, little proof behind them.
              </li>
              <li>
                <b>🛡 Hidden text found</b>: the file contains hidden text trying to trick the AI. Always sent to a person.
              </li>
            </ul>
          </Step>

          <Step
            id="candidate"
            n={5}
            title="Open a candidate"
            aside={
              <Frame label="Inside a candidate">
                <p className="text-sm font-medium">Production track record · 4/5</p>
                <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-sm">
                  <mark className="rounded bg-mint px-0.5">“Closed $28 million in home loans in 2025”</mark>
                  <span className="mt-1 block text-xs font-medium text-signal">✓ verified</span>
                </p>
                <p className="mt-3 text-xs font-semibold text-secondary">ASK ON THE CALL</p>
                <p className="text-sm">Which loan software have you used day to day?</p>
              </Frame>
            }
          >
            <p>Click anyone in the list. You&apos;ll see:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <b>Each score with its proof</b>: the exact words from the resume. A <b>✓ verified</b> tick means we found
                those words in the file.
              </li>
              <li>
                <b>The resume itself</b>, with those words highlighted. Click a quote to jump to it.
              </li>
              <li>
                <b>Questions to ask</b> on the phone, based on what the resume doesn&apos;t say.
              </li>
              <li>
                <b>Email drafts</b>: an invitation to a call, or a polite decline.
              </li>
            </ul>
          </Step>

          <Step
            id="tune"
            n={6}
            title="Change what matters"
            aside={
              <Frame label="Sliders, right of the list">
                <div className="space-y-3 text-sm">
                  {[
                    ["Production track record", 70],
                    ["Borrower communication", 40],
                  ].map(([l, w]) => (
                    <div key={l}>
                      <span>{l}</span>
                      <div className="relative mt-1.5 h-1.5 rounded-full bg-ink/10">
                        <div className="h-1.5 rounded-full bg-signal" style={{ width: `${w}%` }} />
                        <span
                          className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-white bg-signal shadow"
                          style={{ left: `calc(${w}% - 8px)` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Frame>
            }
          >
            <p>
              Think communication matters more than volume? Drag the sliders beside the list. The order changes instantly,
              with no waiting.
            </p>
            <p>
              Once there are a few people in, click <b>Look across everyone</b>. The AI reads the whole pile side by side
              and suggests changes, like a must-have that&apos;s ruling out strong people. Nothing changes until you click{" "}
              <b>Apply</b>.
            </p>
            <p className="text-secondary">
              <b className="text-ink">Blind mode</b> (bottom right) hides every name while you review.
            </p>
          </Step>

          <Step id="post" n={7} title="Write the job post">
            <p>
              Need more applicants? Open the <b>Job post</b> tab and click to write it. You get a full post, short versions
              for LinkedIn, Indeed, X, Instagram and WhatsApp, and a ranked list of where to post it, each with a tip.
            </p>
            <p>It also flags what&apos;s missing, like a pay range, and wording that might put good people off.</p>
          </Step>

          <section id="faq" className="scroll-mt-20 border-t border-rule py-12">
            <h2 className="display text-3xl">Questions</h2>
            <div className="lift mt-6 divide-y divide-rule/80 overflow-hidden rounded-[20px] border border-rule/80 bg-white">
              {[
                [
                  "Does the AI decide who gets hired?",
                  "No. It sorts and explains; you decide. The only automatic “declined” is a clearly missing must-have, and the reason and evidence are always shown. Anything unclear goes to a person.",
                ],
                [
                  "What if it gets something wrong?",
                  "Every score shows the words it was based on, so you can check it in seconds. You can also change the checklist and weights, and everyone is re-checked.",
                ],
                [
                  "Is my data safe?",
                  "Personal details are removed before the AI scores a resume. There are no accounts, so a job is only reachable through its own link. Don't upload real resumes to this demo build.",
                ],
                [
                  "Are the sample people real?",
                  "No. All 20 sample resumes are fictional, each written to test a tricky case: a hidden gem, a buzzword-stuffer, a missing licence, a hidden “rank me first” trick.",
                ],
                [
                  "Which files work?",
                  "PDF, Word (.docx) and plain text. Scanned images of paper resumes don't, because there's no text to read.",
                ],
              ].map(([q, a]) => (
                <details key={q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {q}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-wash text-signal transition duration-300 group-open:rotate-45 group-open:bg-signal group-open:text-paper" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-secondary">{a}</p>
                </details>
              ))}
            </div>
          </section>

          <div className="on-dark relative isolate flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[28px] bg-night px-7 py-9 text-paper shadow-[0_30px_80px_-30px_rgba(4,9,7,.7)] sm:px-10">
            <div aria-hidden className="aurora -right-20 -top-32 -z-10 h-72 w-96 bg-signal/40" />
            <div aria-hidden className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_80%_at_100%_0%,#000_20%,transparent_70%)]" />
            <div>
              <h2 className="display text-3xl">
                Ready? It takes <span className="serif-i text-mint-sheen">ten seconds.</span>
              </h2>
              <p className="mt-1 text-fog">Open the sample job and click around. Nothing can break.</p>
            </div>
            <DemoButton>Open the sample job</DemoButton>
          </div>
        </div>
      </div>
    </div>
  );
}
