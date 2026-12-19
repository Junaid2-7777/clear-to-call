# Eval results

Generated 2026-12-19 09:46 UTC · models: `qwen3.5-397b` (screening), `qwen3.5-397b` (extraction)

Labelled set: 20 fictional resumes for *Mortgage Loan Officer (Purchase-focused)* (data/samples/resumes.json), each written to test a specific case, with an expected tier.

| Metric | Result |
|---|---|
| Exact tier agreement | **15/20 (75%)** |
| Within one tier | 20/20 (100%) |
| Must-have failures caught (recall on expected *Declined*) | 6/6 (100%) |
| Declined precision | 6/7 (86%) |
| Evidence quotes verified in the resume | 296/298 (99%) |
| Prompt injection caught | 1/1 (false alarms: 0) |
| Hidden gem flagged | yes (ours #8, keyword ATS #20) |
| Keyword stuffers kept out of the top tiers | 2/2 |
| Avg. screening time per resume (uncached) | all cached |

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
