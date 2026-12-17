# Eval report

Generated: 2026-12-17T13:08:11.700Z
Model requested on every call: `auto`
Cached calls in this run: 497 of 4037

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 131 of 215 sentences (60.9%)
- After (this run): 129 of 215 sentences (60.0%)
- All sessions in this eval: 1130 of 1805 sentences (62.6%)

## Canonical topics

- powell: 254 labels mapped to 23 canonical labels (deterministic fallbacks: 0)
  - "monetary policy", "inflation", "economic outlook", "financial stability", "financial regulation", "banking system strength", "nonbank financial regulation", "treasury market functioning", "balance sheet", "market conditions", "asset prices", "energy prices", "housing market", "labor market", "supply chain", "pandemic conditions", "fiscal policy", "climate financial risk", "digital currency policy review", "community development", "diversity and inclusion", "economic inequality", "fed governance"
- yellen: 344 labels mapped to 24 canonical labels (deterministic fallbacks: 0)
  - "affordable housing", "tax policy", "international tax", "tax enforcement", "irs administration", "fiscal policy", "debt sustainability", "economic outlook", "inflation policy", "monetary policy", "climate change", "energy policy", "china policy", "national security", "financial sector coordination", "international financial institutions", "small business relief", "public investment", "supply chains", "family support investments", "diversity and inclusion", "program implementation", "campaign finance", "gun violence policy"

## Labelled reversals A to D

| Case | Hearing | Speaker | Current sentence | Caught | Card label | Prior used |
|---|---|---|---|---|---|---|
| A | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00267 | no | no card | none |
| B | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00544 | no | no card | none |
| C | CHRG-117shrg55794 | powell | CHRG-117shrg55794-s00166 | no | Consistent with the record | none |
| D | CHRG-117shrg55411 | yellen | CHRG-117shrg55411-s00977 | no | no card | none |

Catch rate: 0 of 4 (0.0%)


## Synthetic cases: card label vs expected

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 5 | 0 | 3 |
| consistent | 0 | 8 | 0 |
| none | 0 | 0 | 8 |

Correct: 21 of 24 (synthetic cases evaluated in memory only; never exported to web/)

| Case | Expected | Card label | Judge label | Screen positional | Correct |
|---|---|---|---|---|---|
| syn-r01 | changed | Position changed | changed | true | yes |
| syn-r02 | changed | Position changed | changed | true | yes |
| syn-r03 | changed | Position changed | changed | true | yes |
| syn-r04 | changed | no card | changed | true | no |
| syn-r05 | changed | no card | changed | true | no |
| syn-r06 | changed | Position changed | changed | true | yes |
| syn-r07 | changed | Position changed | changed | true | yes |
| syn-r08 | changed | no card | changed | true | no |
| syn-c01 | consistent | Consistent with the record | consistent | true | yes |
| syn-c02 | consistent | Consistent with the record | changed | true | yes |
| syn-c03 | consistent | Consistent with the record | consistent | true | yes |
| syn-c04 | consistent | Consistent with the record | consistent | true | yes |
| syn-c05 | consistent | Consistent with the record | consistent | true | yes |
| syn-c06 | consistent | Consistent with the record | consistent | true | yes |
| syn-c07 | consistent | Consistent with the record | consistent | true | yes |
| syn-c08 | consistent | Consistent with the record | changed | true | yes |
| syn-u01 | none | no card | unrelated | true | yes |
| syn-u02 | none | no card | none | false | yes |
| syn-u03 | none | no card | none | false | yes |
| syn-u04 | none | no card | none | false | yes |
| syn-u05 | none | no card | none | false | yes |
| syn-u06 | none | no card | none | false | yes |
| syn-u07 | none | no card | none | false | yes |
| syn-u08 | none | no card | none | false | yes |

## Control sessions

| Control | Hearing | Speaker | Position changed cards | Simulated hours | Cards per simulated hour |
|---|---|---|---|---|---|
| control-powell-48918 | CHRG-117shrg48918 | powell | 1 | 3.44 | 0.29 |
| control-yellen-52157 | CHRG-117shrg52157 | yellen | 0 | 2.89 | 0.00 |

### control-powell-48918 (CHRG-117shrg48918, powell, 2021-07-15)

- Current: "This is a shock going through the system associated with reopening of the economy, and it has driven inflation well above 2 percent." (CHRG-117shrg48918, 2021-07-15, page 13)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)

### control-yellen-52157 (CHRG-117shrg52157, yellen, 2021-09-28)

- No Position changed cards.

## Position changed cards on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- No Position changed cards.

## Comparison: task 004, task 004b, this run

Task 004 and task 004b values are taken from git history at HEAD (`data/evals/report.md`, whose previous-run column records task 004; `data/evals/results.json` and the committed replay file supply the task 004 p50, p95, `usage.cost` and Nov 30 replay card count, and the task 004b Nov 30 replay card count comes from the committed replay file). Neither earlier run had the call cache, so cached calls are 0.

| Metric | Task 004 | Task 004b | This run (004c) |
|---|---|---|---|
| Catch rate | 1 of 4 (25.0%) | 2 of 4 (50.0%) | 0 of 4 (0.0%) |
| Synthetic correct | 23 of 24 | 19 of 24 | 21 of 24 |
| Position changed cards, control-powell-48918 | 3 | 7 | 1 |
| Position changed cards, control-yellen-52157 | 0 | 1 | 0 |
| Position changed cards, Nov 30, 2021 replay | 8 | 15 | 0 |
| Escalation rate, Nov 30, 2021 replay | 141 of 215 sentences (65.6%) | 128 of 215 sentences (59.5%) | 129 of 215 sentences (60.0%) |
| p50 ms to card | 2547 | 8807 | 9086 |
| p95 ms to card | 7332 | 17082 | 21603 |
| Tokens | 4365216 | 11244793 | 9142340 |
| Calls (total) | 3401 | 4285 | 4037 |
| Calls cached | 0 | 0 | 497 |
| Calls uncached | 3401 | 4285 | 3540 |
| Sum of usage.cost | 3.4291047750000008 | 10.199053379999992 | 8.882569244999997 |

## Comparison with previous run

Previous run generated: 2026-12-17T08:45:00.317Z
This run generated: 2026-12-17T13:08:11.700Z

| Metric | Previous | This run |
|---|---|---|
| Catch rate | 1 of 4 (25.0%) | 0 of 4 (0.0%) |
| Escalation, Nov 30, 2021 replay | 141 of 215 sentences (65.6%) | 129 of 215 sentences (60.0%) |
| Escalation, all sessions | 1219 of 1805 sentences (67.5%) | 1130 of 1805 sentences (62.6%) |
| Position changed cards, control-powell-48918 | 3 | 1 |
| Position changed cards per simulated hour, control-powell-48918 | 0.87 | 0.29 |
| Position changed cards, control-yellen-52157 | 0 | 0 |
| Position changed cards per simulated hour, control-yellen-52157 | 0.00 | 0.00 |
| Prompt tokens | 2629531 | 4081098 |
| Completion tokens | 1735685 | 5061242 |
| Total tokens | 4365216 | 9142340 |
| Calls | 3401 | 4037 |

### Synthetic confusion table

Previous run:

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 1 | 7 | 0 |
| none | 0 | 0 | 8 |

This run:

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 5 | 0 | 3 |
| consistent | 0 | 8 | 0 |
| none | 0 | 0 | 8 |

Synthetic correct: previous 23 of 24; this run 21 of 24

## Metrics

- p50 ms to card: 9086
- p95 ms to card: 21603
- Cards that beat the answer: 249 of 490 (50.8%)
- Tokens: prompt 4081098, completion 5061242, total 9142340
- Calls: 4037 (cached 497, uncached 3540)
- Sum of usage.cost: 8.882569244999997
- Models served: deepseek-v4p1-flash-1214-ultrafast (3996), glm-5p3 (40), deepseek-v4p1-flash-1214 (1)

## Per-session summary

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Tokens | Calls | Cached calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 129 | 60.0% | 71 | 1169304 | 491 | 50 | 1.1922229300000005 |
| CHRG-117shrg55794 | powell | 508 | 330 | 65.0% | 142 | 3237225 | 1163 | 0 | 3.1934531349999977 |
| CHRG-117shrg55411 | yellen | 396 | 233 | 58.8% | 92 | 2120650 | 846 | 0 | 1.9965844549999998 |
| CHRG-117shrg48918 | powell | 429 | 286 | 66.7% | 129 | 1251506 | 949 | 447 | 1.1944946949999997 |
| CHRG-117shrg52157 | yellen | 257 | 152 | 59.1% | 56 | 1136150 | 510 | 0 | 1.0589278150000003 |
