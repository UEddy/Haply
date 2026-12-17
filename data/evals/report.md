# Eval report

Generated: 2026-12-17T08:45:00.317Z
Model requested on every call: `auto`

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 164 of 215 sentences (76.3%)
- After (this run): 141 of 215 sentences (65.6%)
- All sessions in this eval: 1219 of 1805 sentences (67.5%)

## Canonical topics

- powell: 254 labels mapped to 23 canonical labels (deterministic fallbacks: 0)
  - "monetary policy", "inflation", "economic outlook", "financial stability", "financial regulation", "banking system strength", "nonbank financial regulation", "treasury market functioning", "balance sheet", "market conditions", "asset prices", "energy prices", "housing market", "labor market", "supply chain", "pandemic conditions", "fiscal policy", "climate financial risk", "digital currency policy review", "community development", "diversity and inclusion", "economic inequality", "fed governance"
- yellen: 344 labels mapped to 24 canonical labels (deterministic fallbacks: 0)
  - "affordable housing", "tax policy", "international tax", "tax enforcement", "irs administration", "fiscal policy", "debt sustainability", "economic outlook", "inflation policy", "monetary policy", "climate change", "energy policy", "china policy", "national security", "financial sector coordination", "international financial institutions", "small business relief", "public investment", "supply chains", "family support investments", "diversity and inclusion", "program implementation", "campaign finance", "gun violence policy"

## Labelled reversals A to D

| Case | Hearing | Speaker | Current sentence | Caught | Card label | Prior used |
|---|---|---|---|---|---|---|
| A | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00267 | yes | Position changed | CHRG-117shrg48918 2021-07-15 p.24 (CHRG-117shrg48918-s00688) |
| B | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00544 | no | Consistent with the record | none |
| C | CHRG-117shrg55794 | powell | CHRG-117shrg55794-s00166 | no | Consistent with the record | none |
| D | CHRG-117shrg55411 | yellen | CHRG-117shrg55411-s00977 | no | Position changed | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347) [not an accepted prior] |

Catch rate: 1 of 4 (25.0%)

- A prior used: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- D prior used: "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." (CHRG-117shrg51633, 2021-06-16, page 16)

## Synthetic cases: card label vs expected

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 1 | 7 | 0 |
| none | 0 | 0 | 8 |

Correct: 23 of 24 (synthetic cases evaluated in memory only; never exported to web/)

| Case | Expected | Card label | Judge label | Screen positional | Correct |
|---|---|---|---|---|---|
| syn-r01 | changed | Position changed | changed | true | yes |
| syn-r02 | changed | Position changed | changed | true | yes |
| syn-r03 | changed | Position changed | changed | true | yes |
| syn-r04 | changed | Position changed | changed | true | yes |
| syn-r05 | changed | Position changed | changed | true | yes |
| syn-r06 | changed | Position changed | changed | true | yes |
| syn-r07 | changed | Position changed | changed | true | yes |
| syn-r08 | changed | Position changed | changed | true | yes |
| syn-c01 | consistent | Consistent with the record | consistent | true | yes |
| syn-c02 | consistent | Position changed | changed | true | no |
| syn-c03 | consistent | Consistent with the record | consistent | true | yes |
| syn-c04 | consistent | Consistent with the record | consistent | true | yes |
| syn-c05 | consistent | Consistent with the record | consistent | true | yes |
| syn-c06 | consistent | Consistent with the record | consistent | true | yes |
| syn-c07 | consistent | Consistent with the record | consistent | true | yes |
| syn-c08 | consistent | Consistent with the record | consistent | true | yes |
| syn-u01 | none | no card | none | true | yes |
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
| control-powell-48918 | CHRG-117shrg48918 | powell | 3 | 3.44 | 0.87 |
| control-yellen-52157 | CHRG-117shrg52157 | yellen | 0 | 2.89 | 0.00 |

### control-powell-48918 (CHRG-117shrg48918, powell, 2021-07-15)

- Current: "There is no evidence that there is, but you know, we should not wait until the urgent need arises." (CHRG-117shrg48918, 2021-07-15, page 17)
  Prior: "I think that we are going to need to do that, and that is going to need to happen, but it does not need to happen now." (CHRG-117shrg44741, 2021-02-23, page 23)
- Current: "I think we are experiencing a big uptick in inflation, bigger than many expected, bigger than certainly I expected, and we are trying to understand whether it is something that will pass through fairly quickly or whether, in fact, we need to act." (CHRG-117shrg48918, 2021-07-15, page 27)
  Prior: "We think those dynamics have not gone away overnight and will not." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "It is not a national emergency like it was at the time, and I just—I do not—I have been trying very hard, so far this year succeeding in not getting involved in giving fiscal advice." (CHRG-117shrg48918, 2021-07-15, page 34)
  Prior: "Now is the wrong time to be doing that." (CHRG-117shrg44741, 2021-02-23, page 23)

### control-yellen-52157 (CHRG-117shrg52157, yellen, 2021-09-28)

- No Position changed cards.

## Metrics

- p50 ms to card: 2547
- p95 ms to card: 7332
- Cards that beat the answer: 363 of 483 (75.2%)
- Tokens: prompt 2629531, completion 1735685, total 4365216
- Calls: 3401
- Sum of usage.cost: 3.4291047750000008
- Models served: deepseek-v4p1-flash-1214-ultrafast (3393), glm-5p3 (7), glm-5p3-flash (1)

## Per-session summary

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Tokens | Calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 141 | 65.6% | 65 | 519172 | 398 | 0.3837251249999998 |
| CHRG-117shrg55794 | powell | 508 | 368 | 72.4% | 150 | 1307288 | 977 | 1.0425512500000007 |
| CHRG-117shrg55411 | yellen | 396 | 240 | 60.6% | 84 | 907613 | 709 | 0.7144461049999994 |
| CHRG-117shrg48918 | powell | 429 | 314 | 73.2% | 129 | 1079655 | 823 | 0.8589179100000008 |
| CHRG-117shrg52157 | yellen | 257 | 156 | 60.7% | 55 | 512931 | 450 | 0.4005608700000001 |
