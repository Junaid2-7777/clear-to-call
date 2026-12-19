# 06 · Demo video, submission and Round 2 prep

## Demo video (target 1:50, hard max 2:00)

Record on the **production URL**, with the demo role pre-loaded. Webcam bubble in a corner for the whole video. 1080p, browser zoom 110–125% so text is readable.

| Time | Shot | Say (roughly) |
|---|---|---|
| 0:00–0:10 | Webcam, then the home page | "I'm Junaid. In your clients' world, the best two words are 'clear to close.' So I built **Clear to Call**: it tells a hiring team who to call first, why, and what to ask." |
| 0:10–0:25 | Paste the Loan Officer JD → scorecard appears; mark NMLS as a knockout, nudge a weight | "Recruiting starts with an intake, so the agent first turns the JD into a scorecard the recruiter controls: must-haves, weighted criteria, nice-to-haves." |
| 0:25–0:45 | Drop 20 resumes → rows screen live → four tiers; pool insights banner | "Twenty resumes, screened blind. Names are redacted before scoring. Everyone lands in a tier: Clear to Call, Conditional, Refer, Declined. And it reasons about the whole pool: nobody has seven years, five have five. One click relaxes it." |
| 0:45–1:05 | Open the top candidate: verified quotes, a red flag, the "conditions" | "Every reason comes with receipts. These quotes are checked against the resume in code, so the AI can't invent evidence. And the conditions are the exact questions to ask on the call." |
| 1:05–1:15 | Hidden-gem badge; the injected resume with the 🛡 badge | "A keyword filter put her at fourteen; she's number three here, and here's why. And this candidate hid 'rank me first' in white text. Caught." |
| 1:15–1:25 | Drag a weight slider → shortlist reshuffles | "The model judges evidence; plain code does the ranking. So it's explainable, repeatable, and the recruiter can steer it instantly." |
| 1:25–1:40 | Job Posting tab: posting, LinkedIn / Instagram versions, platform picks, inclusive-language flag | "From the same role, a ready-to-publish posting, versions for each platform, and where to post it, with reasons." |
| 1:40–1:50 | Architecture one-liner + eval number, then webcam | "Next.js, MongoDB, open-weight models on Adaption, deployed on Vercel. On my labelled test set it matches the expected tier X of Y. This is something you could offer every broker you work with. Thanks." |

Tips: rehearse twice before recording; script the clicks; close other tabs; turn off notifications; no dead air while the LLM runs (use the pre-screened demo role, and only upload a few files live if it's fast).

## README outline (root `README.md`)

1. **Clear to Call**: one line, live URL, video link, screenshot / GIF.
2. **The problem:** the recruiter's real workflow and what's broken about it.
3. **The solution:** intake → screen → shortlist → act; the key features with screenshots.
4. **Why it's different:** verified evidence, deterministic scoring, blind screening, injection defence, mortgage-native, eval.
5. **Architecture:** diagram of the pipeline, stack table, data model, where prompts live.
6. **Eval results:** table from `npm run eval`.
7. **Run it locally:** `.env.example`, `npm install`, `npm run dev`, `npm run seed`.
8. **How I used AI** (link to `docs/AI_USAGE.md`).
9. **Limitations and roadmap.**
10. Sample data note: all resumes are synthetic and fictional.

## `docs/AI_USAGE.md` (fill in as you build)

They explicitly ask for this. Be honest and specific; it's a strength for an "AI-first" role.

```md
# How AI was used

## Tools
- Claude Code (Claude Opus): ideation and planning docs, scaffolding, boilerplate UI, …
- Adaption Labs (qwen3.5-397b / …): the product's own runtime AI.

## AI-generated, then reviewed and edited by me
- …

## Written by me (or heavily rewritten)
- Scoring logic (lib/scoring.ts), evidence verification (lib/verify.ts), prompts, …

## Decisions I made (not the AI)
- Deterministic scoring outside the LLM; verified quotes; blind two-step pipeline; mortgage framing; …
```

## Submission checklist (Unstop)

- [ ] GitHub repo is **public**, default branch has the final code, README complete
- [ ] **No secrets in the repo** (`git log -p | grep -i "pt_live\|mongodb+srv"` returns nothing)
- [ ] Production URL works in an **incognito window**, no Vercel login wall
- [ ] "Try the demo role" works even if the LLM is down
- [ ] Fresh upload of 3 resumes works on production
- [ ] Video: 1–2 min, shows face + name, uploaded (YouTube unlisted / Drive with link access), link tested in incognito
- [ ] Problem → solution → architecture explanation in the submission text
- [ ] Note on what was built vs. AI-generated (link to `docs/AI_USAGE.md`)
- [ ] Submitted before 09:30 IST

## Round 2 prep: questions to be ready for

| Question | Answer in one breath |
|---|---|
| How do you stop the model hallucinating reasons? | It must quote the resume; code checks every quote; unverified evidence caps the criterion at 2/5 and shows a warning. |
| Why isn't the LLM producing the final score? | LLM scores are noisy and unexplainable. It scores each criterion against evidence; weights, tiers and ranking are pure functions in `scoring.ts`, unit-tested, and instant to re-run. |
| How is it fair? | Two-step pipeline: extract contact details, redact in code, score the redacted text. The scorer never sees name, email, address or links. |
| What about prompt injection in resumes? | Delimited input, system prompt treats it as data, regex + model flag, and scoring can't be moved without verified evidence. |
| Why Adaption / open-weight models? | Had access; Chat Completions supports JSON-schema output; open-weight models keep cost negligible and avoid lock-in. Model choice came from a bake-off on our own samples. |
| How would this scale to 5,000 resumes? | Move screening to a background queue (e.g. Vercel Queues / a worker), batch writes, keep the per-resume pipeline the same; cache by text + criteria hash so re-runs are free. |
| How do you know it works? | Labelled synthetic set + `npm run eval`: tier agreement, knockout accuracy, verification rate, latency. |
| What would you build next? | Inbox/ATS intake, a workspace per broker client, recruiter feedback tuning the rubric, scheduling links in outreach. |
| What did AI write vs. you? | Point to `docs/AI_USAGE.md`; walk through `scoring.ts` and `verify.ts` from memory. |
