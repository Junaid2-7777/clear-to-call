# 05 · Build plan: 20 hours, solo

Written at 14:00 IST, Sat 19 Dec. Deadline **10:00 IST, Sun 20 Dec**. Submit by **09:30** at the latest.

## Rules for the build

1. **Deploy in the first hour**, then every push redeploys. Never be more than one commit away from a working live URL.
2. **Commit small and often** with clear messages. The history proves the work happened in the window (originality rule).
3. **P0 before P1, always.** P0 is frozen at 01:30. Nothing from P1 starts until every P0 item works on the live URL.
4. **Understand every file before committing it.** Round 2 is a code walkthrough.
5. **Keep `docs/AI_USAGE.md` updated as you go** (what was AI-generated, what was hand-written or reviewed, how AI was used). Don't reconstruct it at the end.

## Priorities

### P0: must ship
- [ ] Scaffold, deploy, env vars, Atlas connection, Adaption smoke test
- [ ] Model bake-off (3 resumes, 2–3 models) → pick `MODEL_STRONG` / `MODEL_FAST`
- [ ] JD → drafted scorecard → editable (knockouts, weighted criteria, nice-to-haves)
- [ ] Upload PDF/DOCX → parse → extract → redact → score → verify → save (one file per request, 4 at a time, live row status)
- [ ] `scoring.ts`: weighted score, evidence cap, tiers, ranks (pure, unit-tested)
- [ ] Shortlist UI: four tiers, row summary, weight sliders that re-rank instantly
- [ ] Candidate drawer: knockouts, per-criterion scores, verified/unverified quotes, red flags, conditions (screening questions)
- [ ] Keyword baseline + Hidden gem / Buzzword risk badges
- [ ] Injection detection + 🛡 badge
- [ ] Job posting: posting + inclusive-language check + pay-transparency nudge + platform versions + platform picks from catalog
- [ ] Pool insights banner with one-click rubric suggestion
- [ ] 20 synthetic resumes + labels, pre-screened demo role, "Try the demo role" button
- [ ] Error states (unreadable file, LLM failure, empty states)
- [ ] README: problem → solution → architecture, live URL, how to run, AI usage

### P1: only if ahead
- [ ] `npm run eval` + results in README (**first P1 pick: highest signal per hour**)
- [ ] Highlight the quote in the resume text pane on click
- [ ] Outreach drafts (invite / decline)
- [ ] Side-by-side compare (2–3 candidates)
- [ ] Ask the pool (chat)
- [ ] Second preset: AI-First Software Engineer
- [ ] Export shortlist (CSV / copy for hiring manager)
- [ ] Per-IP rate limit

## Schedule (IST)

| Time | Block | Done when |
|---|---|---|
| **14:15–15:00** | Setup: `create-next-app`, Tailwind, shadcn, Atlas cluster + user + network access, Vercel project + env vars, `lib/llm.ts`, `GET /models` smoke test. **Deploy a hello page.** | Live URL loads; one JSON-schema call to Adaption returns valid JSON. |
| **15:00–15:45** | Samples first pass: write 6 synthetic resumes (JSON) + `make-samples.ts` → PDF. Bake-off on 3 of them. | Models chosen, written in `docs/model-bakeoff.md`. |
| **15:45–17:00** | Role intake: JD → scorecard prompt + schema, Role model, Scorecard editor UI with weight sliders. | Paste a JD, get an editable scorecard, saved in Mongo. |
| **17:00–19:30** | Screening pipeline: parse, hash/cache, injection scan, extract, redact, score, verify, keyword score, save. Upload route + client queue with live status. | 6 resumes screen end to end on the live URL. |
| **19:30–20:00** | Break. Eat. Walk. | |
| **20:00–22:00** | Shortlist UI: `scoring.ts` + tests, tiers, rows, badges, instant re-rank, candidate drawer. | The core demo works: drop resumes → tiers → drawer with verified quotes → slider reshuffles. |
| **22:00–23:30** | Job posting: posting prompt, word-list check, pay-transparency nudge, platform catalog JSON, platform versions + picks, UI with copy buttons. | Second feature complete. |
| **23:30–00:30** | Pool insights + apply suggestion. Remaining 14 sample resumes (all archetypes incl. injection + DOCX), labels. | 20 samples ready. |
| **00:30–01:30** | `seed-demo.ts`, "Try the demo role", error states, mobile-safe layout check. **P0 freeze.** Full flow on production URL. | Everything in P0 works on the live URL. |
| **01:30–05:30** | **Sleep.** A clear head for the video and the final hour is worth more than one more feature. | |
| **05:30–07:00** | P1 in order: eval → quote highlight → outreach → compare. README with architecture diagram, eval results, AI usage, limitations, roadmap. | README complete. |
| **07:00–08:30** | Record the video (script in [06-demo-and-submission.md](06-demo-and-submission.md)). Two or three takes; light edit. | 1:45–2:00 video exported. |
| **08:30–09:30** | Final production check in an incognito window. Merge to `main`. Submit on Unstop. | **Submitted.** |
| 09:30–10:00 | Buffer. Do not touch the code. | |

## If we fall behind

Cut in this order (last = protected):
1. Second preset role
2. Pool insights "apply" button (keep the banner text)
3. Platform versions beyond LinkedIn + Indeed
4. Hidden gem / buzzword badges (keep keyword rank in the drawer)
5. Blind redaction step (merge extract + score into one call; keep the "blind" claim out of the video)

**Never cut:** verified quotes, deterministic scoring with sliders, tiers, the demo role, the live URL.

## Using AI tools during the build

- Use Claude Code for scaffolding and boilerplate; write or carefully review the core logic (`scoring.ts`, `verify.ts`, pipeline, prompts).
- Keep prompts in `/prompts` as readable files with comments explaining the rules.
- Log notable AI usage in `docs/AI_USAGE.md` as you go: tool, what it produced, what you changed.
