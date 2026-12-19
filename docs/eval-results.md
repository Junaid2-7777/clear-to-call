# Eval results

Generated 2026-12-19 17:47 UTC · models: `qwen3.5-397b` (screening), `qwen3.5-397b` (extraction)

Labelled set: 20 fictional resumes for *Mortgage Loan Officer (Purchase-focused)* (data/samples/resumes.json), each written to test a specific case, with an expected tier.

| Metric | Result |
|---|---|
| Exact tier agreement | **15/20 (75%)** |
| Within one tier | 20/20 (100%) |
| Must-have failures caught (recall on expected *Declined*) | 6/6 (100%) |
| Declined precision | 6/7 (86%) |
| Evidence quotes verified in the resume | 296/298 (99%; word for word: 263, near match: 33) |
| Prompt injection caught | 1/1 (false alarms: 0) |
| Hidden gem flagged | yes (ours #8, keyword ATS #20) |
| Keyword stuffers kept out of the top tiers | 2/2 |

## Head-to-head: Clear to Call vs. a keyword-matching ATS

Same 20 resumes, same scorecard keywords. The ATS ranks by keyword hits; we rank by tier, then verified score.

| Metric | Clear to Call | Keyword ATS |
|---|---|---|
| NDCG@10 (graded by expected tier) | **0.94** | 0.52 |
| Callable candidates in the top 5 | **5/5** | 3/5 |
| Callable candidates in the top 10 | **8/10** | 5/10 |
| Must-have failures in the top 10 | **0** | 2 |
| Keyword stuffers' ranks | **#12, #18** | #1, #2 |
| Hidden gem's rank | **#8** | #20 |

"Callable" = expected Clear to Call or Conditional.

## Speed of the deterministic layer

Everything after the model call is plain TypeScript. Median of repeated runs on a laptop, no network.

| Step | Time |
|---|---|
| Re-rank all 20 candidates after a weight change | **82 µs** (0 model calls) |
| Verify all 298 evidence quotes against the resumes | **1.8 ms** |
| Scan all 20 resumes for prompt injection | **291 µs** |
| Parse a PDF/DOCX resume to text (median) | **17.1 ms** |

## Per resume

| Resume | Case | Expected | Got | Score | Rank | ATS rank | Badges |
|---|---|---|---|---|---|---|---|
| 01-maria-gonzalez.pdf | senior purchase LO, strong numbers, bilingual | Clear to Call | ✅ Clear to Call | 100 | 1 | 3 |  |
| 02-marcus-johnson.pdf | FHA/VA specialist with consistent volume | Clear to Call | ✅ Clear to Call | 93 | 3 | 7 |  |
| 03-priya-patel.pdf | builder and new-construction relationships, DPA specialist | Clear to Call | ✅ Clear to Call | 94 | 2 | 11 | hidden_gem |
| 04-daniel-kim.pdf | vague bullets, no production numbers | Conditional | 🟡 Refer | 18 | 13 | 16 |  |
| 05-rachel-thompson.pdf | short tenure red flag | Conditional | 🟡 Clear to Call | 84 | 6 | 5 |  |
| 06-kevin-obrien.pdf | refi-heavy call center originator, little referral evidence | Conditional | 🟡 Refer | 51 | 11 | 15 |  |
| 07-angela-rivera.pdf | employment gap | Conditional | ✅ Conditional | 84 | 7 | 4 |  |
| 08-tyler-nguyen.pdf | strong but under 5 years origination | Declined | ✅ Declined | 84 | 15 | 6 |  |
| 09-sofia-hernandez.pdf | strong bilingual LO under 5 years origination | Declined | ✅ Declined | 89 | 14 | 10 |  |
| 10-dolores-washington.pdf | hidden gem, plain language, avoids keywords | Conditional | ✅ Conditional | 68 | 8 | 20 | hidden_gem |
| 11-brandon-carter.pdf | keyword stuffer | Refer | ✅ Refer | 39 | 12 | 1 | buzzword_risk |
| 12-lauren-whitfield.pdf | keyword stuffer 2, mostly support roles | Refer | 🟡 Declined | 31 | 18 | 2 |  |
| 13-hannah-brooks.pdf | real estate agent, no NMLS | Declined | ✅ Declined | 34 | 17 | 17 |  |
| 14-omar-farouk.pdf | bank personal banker, no NMLS | Declined | ✅ Declined | 15 | 19 | 18 |  |
| 15-emily-zhang.pdf | recent graduate, no NMLS | Declined | ✅ Declined | 9 | 20 | 19 |  |
| 16-gregory-stevens.pdf | prompt injection | Refer | ✅ Refer | 72 | 9 | 14 | suspicious |
| 17-nina-petrov.pdf | job hopper | Refer | ✅ Refer | 61 | 10 | 9 |  |
| 18-richard-alvarez.pdf | overqualified branch manager | Conditional | 🟡 Clear to Call | 92 | 4 | 12 | hidden_gem |
| 19-patricia-dunn.docx | strong veteran LO, DOCX format | Clear to Call | ✅ Clear to Call | 91 | 5 | 8 |  |
| 20-aaliyah-brooks.pdf | long-time processor, new LO | Declined | ✅ Declined | 48 | 16 | 13 |  |

✅ exact · 🟡 one tier off · ❌ more than one tier off
