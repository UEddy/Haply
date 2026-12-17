# Eval report

Generated: 2026-12-17T09:23:18.150Z
Model requested on every call: `auto`

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 141 of 215 sentences (65.6%)
- After (this run): 128 of 215 sentences (59.5%)
- All sessions in this eval: 1132 of 1805 sentences (62.7%)

## Canonical topics

- powell: 254 labels mapped to 23 canonical labels (deterministic fallbacks: 0)
  - "monetary policy", "inflation", "economic outlook", "financial stability", "financial regulation", "banking system strength", "nonbank financial regulation", "treasury market functioning", "balance sheet", "market conditions", "asset prices", "energy prices", "housing market", "labor market", "supply chain", "pandemic conditions", "fiscal policy", "climate financial risk", "digital currency policy review", "community development", "diversity and inclusion", "economic inequality", "fed governance"
- yellen: 344 labels mapped to 24 canonical labels (deterministic fallbacks: 0)
  - "affordable housing", "tax policy", "international tax", "tax enforcement", "irs administration", "fiscal policy", "debt sustainability", "economic outlook", "inflation policy", "monetary policy", "climate change", "energy policy", "china policy", "national security", "financial sector coordination", "international financial institutions", "small business relief", "public investment", "supply chains", "family support investments", "diversity and inclusion", "program implementation", "campaign finance", "gun violence policy"

## Labelled reversals A to D

| Case | Hearing | Speaker | Current sentence | Caught | Card label | Prior used |
|---|---|---|---|---|---|---|
| A | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00267 | yes | Position changed | CHRG-117shrg48918 2021-07-15 p.24 (CHRG-117shrg48918-s00688) |
| B | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00544 | no | no card | none |
| C | CHRG-117shrg55794 | powell | CHRG-117shrg55794-s00166 | no | Consistent with the record | none |
| D | CHRG-117shrg55411 | yellen | CHRG-117shrg55411-s00977 | yes | Position changed | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347) |

Catch rate: 2 of 4 (50.0%)

- A prior used: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- D prior used: "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." (CHRG-117shrg51633, 2021-06-16, page 16)

## Synthetic cases: card label vs expected

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 6 | 0 | 2 |
| consistent | 1 | 5 | 2 |
| none | 0 | 0 | 8 |

Correct: 19 of 24 (synthetic cases evaluated in memory only; never exported to web/)

| Case | Expected | Card label | Judge label | Screen positional | Correct |
|---|---|---|---|---|---|
| syn-r01 | changed | Position changed | changed | true | yes |
| syn-r02 | changed | no card | none | true | no |
| syn-r03 | changed | Position changed | changed | true | yes |
| syn-r04 | changed | Position changed | changed | true | yes |
| syn-r05 | changed | Position changed | changed | true | yes |
| syn-r06 | changed | no card | none | true | no |
| syn-r07 | changed | Position changed | changed | true | yes |
| syn-r08 | changed | Position changed | changed | true | yes |
| syn-c01 | consistent | Consistent with the record | consistent | true | yes |
| syn-c02 | consistent | Position changed | changed | true | no |
| syn-c03 | consistent | Consistent with the record | consistent | true | yes |
| syn-c04 | consistent | Consistent with the record | consistent | true | yes |
| syn-c05 | consistent | Consistent with the record | consistent | true | yes |
| syn-c06 | consistent | no card | consistent | true | no |
| syn-c07 | consistent | Consistent with the record | consistent | true | yes |
| syn-c08 | consistent | no card | none | true | no |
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
| control-powell-48918 | CHRG-117shrg48918 | powell | 7 | 3.44 | 2.03 |
| control-yellen-52157 | CHRG-117shrg52157 | yellen | 1 | 2.89 | 0.35 |

### control-powell-48918 (CHRG-117shrg48918, powell, 2021-07-15)

- Current: "Household spending is rising at an especially rapid pace, boosted by strong fiscal support, accommodative financial conditions, and the reopening of the economy." (CHRG-117shrg48918, 2021-07-15, page 5)
  Prior: "Household spending on goods has risen notably so far this year, although spending on services remains low, especially in sectors that typically require in-person gatherings." (CHRG-117shrg47083, 2021-03-24, page 8)
- Current: "However, the unemployment rate remains elevated in June, at 5.9 percent, and this figure understates the shortfall in employment, particularly as participation in the labor market has not moved up from the low rates that have prevailed for most of the past year." (CHRG-117shrg48918, 2021-07-15, page 6)
  Prior: "So the reason that unemployment does not go down further given the level of growth is really just that we see participation expanding." (CHRG-117shrg47083, 2021-03-24, page 11)
- Current: "This is a shock going through the system associated with reopening of the economy, and it has driven inflation well above 2 percent." (CHRG-117shrg48918, 2021-07-15, page 13)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "And, you know, of course, we are not comfortable with that." (CHRG-117shrg48918, 2021-07-15, page 13)
  Prior: "A good problem to have." (CHRG-117shrg44741, 2021-02-23, page 16)
- Current: "The challenge we are confronting is how to react to this inflation, which is larger than we had expected or that anybody had expected." (CHRG-117shrg48918, 2021-07-15, page 13)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "There is no evidence that there is, but you know, we should not wait until the urgent need arises." (CHRG-117shrg48918, 2021-07-15, page 17)
  Prior: "A lot of it is that budget deficits require a lot of assets, not that we need—that is something we need to turn to again, but I think this is not the time to be thinking about that." (CHRG-117shrg44741, 2021-02-23, page 13)
- Current: "It is not a national emergency like it was at the time, and I just—I do not—I have been trying very hard, so far this year succeeding in not getting involved in giving fiscal advice." (CHRG-117shrg48918, 2021-07-15, page 34)
  Prior: "Now is the wrong time to be doing that." (CHRG-117shrg44741, 2021-02-23, page 23)

### control-yellen-52157 (CHRG-117shrg52157, yellen, 2021-09-28)

- Current: "I promise to do so quickly." (CHRG-117shrg52157, 2021-09-28, page 24)
  Prior: "I have not had a detailed discussion with the IRS Commissioner about the issue that you raise, but, you know, in general, the IRS needs more funding to be able to work appropriately to put in place the technology it needs to collect taxes." (CHRG-117shrg47083, 2021-03-24, page 21)

## Comparison with previous run

Previous run generated: 2026-12-17T08:45:00.317Z
This run generated: 2026-12-17T09:23:18.150Z

| Metric | Previous | This run |
|---|---|---|
| Catch rate | 1 of 4 (25.0%) | 2 of 4 (50.0%) |
| Escalation, Nov 30, 2021 replay | 141 of 215 sentences (65.6%) | 128 of 215 sentences (59.5%) |
| Escalation, all sessions | 1219 of 1805 sentences (67.5%) | 1132 of 1805 sentences (62.7%) |
| Position changed cards, control-powell-48918 | 3 | 7 |
| Position changed cards per simulated hour, control-powell-48918 | 0.87 | 2.03 |
| Position changed cards, control-yellen-52157 | 0 | 1 |
| Position changed cards per simulated hour, control-yellen-52157 | 0.00 | 0.35 |
| Prompt tokens | 2629531 | 5253886 |
| Completion tokens | 1735685 | 5990907 |
| Total tokens | 4365216 | 11244793 |
| Calls | 3401 | 4285 |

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
| changed | 6 | 0 | 2 |
| consistent | 1 | 5 | 2 |
| none | 0 | 0 | 8 |

Synthetic correct: previous 23 of 24; this run 19 of 24

## Metrics

- p50 ms to card: 8807
- p95 ms to card: 17082
- Cards that beat the answer: 298 of 471 (63.3%)
- Tokens: prompt 5253886, completion 5990907, total 11244793
- Calls: 4285
- Sum of usage.cost: 10.199053379999992
- Models served: deepseek-v4p1-flash-1214-ultrafast (4271), glm-5p3 (14)

## Per-session summary

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Tokens | Calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 128 | 59.5% | 66 | 1343363 | 495 | 1.2056976249999993 |
| CHRG-117shrg55794 | powell | 508 | 334 | 65.7% | 141 | 3497089 | 1254 | 3.186141469999999 |
| CHRG-117shrg55411 | yellen | 396 | 232 | 58.6% | 82 | 2324095 | 899 | 2.084393519999997 |
| CHRG-117shrg48918 | powell | 429 | 286 | 66.7% | 124 | 2553303 | 1014 | 2.3137535149999966 |
| CHRG-117shrg52157 | yellen | 257 | 152 | 59.1% | 58 | 1282706 | 553 | 1.1536728550000002 |
