# Clear to Call: ideation and plan

> **Know who to call first, and why.**
> An AI recruiting agent that screens a batch of resumes against a role, ranks them into underwriting-style tiers, and backs every reason with quotes it has checked against the resume. It also turns the same role into a ready-to-publish job posting with platform-specific versions and recommendations.

Built solo for the **SuperKreatives Buildathon 2026** (24 hours, deadline **Sun 20 Dec 2026, 10:00 IST**).

## Read in this order

| Doc | What's in it |
|---|---|
| [01-context.md](01-context.md) | The brief, who SuperKreatives is, what the judges really want, rules, submission requirements |
| [02-winning-strategy.md](02-winning-strategy.md) | What everyone else will build, our 10 edges, the demo moments, what we cut, risks |
| [03-product.md](03-product.md) | Workflow, screens, scoring rules, tiers, badges, demo dataset, roadmap |
| [04-architecture.md](04-architecture.md) | Stack, Adaption Labs API, pipeline, data model, routes, folders, deployment |
| [05-build-plan.md](05-build-plan.md) | P0 / P1, hour-by-hour schedule, what to cut if behind |
| [06-demo-and-submission.md](06-demo-and-submission.md) | Video script, README outline, AI usage note, submission checklist, Round 2 Q&A |
| [AI_USAGE.md](AI_USAGE.md) | Running log of how AI tools were used (required by the organisers) |

## The plan on one page

- **Insight:** recruiters don't need a score; they need *who to call first, why, can I trust it, what do I ask*.
- **Workflow:** intake (JD → editable scorecard) → screen (blind, evidence-based, live) → shortlist (Clear to Call / Conditional / Refer / Declined) → act (screening questions, outreach, job posting).
- **Edges:** verified evidence quotes · deterministic, steerable scoring · mortgage-native framing and demo · hidden-gem vs. keyword-ATS badge · prompt-injection defence · blind scoring · pool insights that suggest rubric changes · marketing-grade posts per platform from a curated catalog · an eval with a number.
- **Stack:** Next.js + TypeScript · MongoDB Atlas · Adaption Labs (open-weight models, Chat Completions with JSON schema) · Vercel.
- **Never cut:** verified quotes, deterministic scoring with sliders, tiers, the pre-screened demo role, the live URL.
