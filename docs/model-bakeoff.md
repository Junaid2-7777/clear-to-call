# Model bake-off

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

