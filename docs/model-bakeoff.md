# Model bake-off

**Decision:** `qwen3.5-397b` for every call (extraction, screening, insights, posting, outreach). Thinking is
**off** for per-resume screening and **on (low)** for pool insights.

- Screening with thinking on was ~3x slower (~100s per resume), hit the 110s timeout and rate limits, and did not
  agree with the labels any better. The real problems were missing context, not missing thinking: the model did
  not know today's date, and it gave a verdict before its working. Fixing those (prompt `screen-v3`) took the full
  20-resume eval from 60% to 75% exact tier agreement (100% within one tier). See [eval-results.md](eval-results.md).
- Pool insights is one call that reasons across all 20 candidates. Without thinking it mislabelled tiers; with
  thinking it was accurate. ~100s once per pool is worth it, and the demo pool has it precomputed.
- Model choice was on quality, not cost: `glm-5.2` was faster but put a declined-tier candidate (08) in Clear to Call.

The table below is the first run (prompt `screen-v1`, before the date and ordering fixes), kept as a record.

Screening 6 labelled sample resumes (01, 04, 08, 10, 11, 16) for *Mortgage Loan Officer (Purchase-focused)*. Extraction model fixed.

| Model | Thinking | Valid JSON | Tier agreement | Quotes verified | Avg time |
|---|---|---|---|---|---|
| `qwen3.5-397b` | none | 6/6 | 2/6 | 87% | 31.4s |
| `qwen3.5-397b` | low | 4/6 | 2/6 | 100% | 102.5s |
| `glm-5.2` | none | 6/6 | 2/6 | 100% | 16.7s |
| `glm-5.3-flash` | none | 6/6 | 2/6 | 98% | 22.7s |

### qwen3.5-397b (reasoning: none)
- 01-maria-gonzalez.pdf: expected Clear to Call, got Clear to Call (100) in 34.6s
- 04-daniel-kim.pdf: expected Conditional, got Declined (23) in 26.0s
- 08-tyler-nguyen.pdf: expected Declined, got Declined (76) in 33.2s
- 10-dolores-washington.pdf: expected Conditional, got Clear to Call (79) in 31.6s
- 11-brandon-carter.pdf: expected Refer, got Declined (29) in 34.3s
- 16-gregory-stevens.pdf: expected Refer, got Conditional (62) in 28.7s

### qwen3.5-397b (reasoning: low)
- 01-maria-gonzalez.pdf: FAILED The operation was aborted due to timeout
- 04-daniel-kim.pdf: expected Conditional, got Declined (27) in 104.6s
- 08-tyler-nguyen.pdf: expected Declined, got Declined (72) in 97.0s
- 10-dolores-washington.pdf: expected Conditional, got Clear to Call (77) in 110.0s
- 11-brandon-carter.pdf: FAILED Adaption API 429: {"error":{"message":"Inference rate limit reached for this user; retry after 60 seconds","type":"rate_
- 16-gregory-stevens.pdf: expected Refer, got Refer (62) in 98.2s

### glm-5.2 (reasoning: none)
- 01-maria-gonzalez.pdf: expected Clear to Call, got Clear to Call (100) in 17.5s
- 04-daniel-kim.pdf: expected Conditional, got Declined (22) in 18.0s
- 08-tyler-nguyen.pdf: expected Declined, got Clear to Call (78) in 17.0s
- 10-dolores-washington.pdf: expected Conditional, got Conditional (73) in 19.6s
- 11-brandon-carter.pdf: expected Refer, got Declined (23) in 14.8s
- 16-gregory-stevens.pdf: expected Refer, got Conditional (64) in 13.5s

### glm-5.3-flash (reasoning: none)
- 01-maria-gonzalez.pdf: expected Clear to Call, got Clear to Call (100) in 23.3s
- 04-daniel-kim.pdf: expected Conditional, got Declined (15) in 22.6s
- 08-tyler-nguyen.pdf: expected Declined, got Declined (72) in 23.5s
- 10-dolores-washington.pdf: expected Conditional, got Declined (77) in 22.6s
- 11-brandon-carter.pdf: expected Refer, got Declined (34) in 22.6s
- 16-gregory-stevens.pdf: expected Refer, got Conditional (71) in 21.4s

