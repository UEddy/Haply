# Eval report

Generated: 2026-12-17T23:26:01.999Z
Model requested on every call: `auto`
Cached calls in this run: 3272 of 3272

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 132 of 215 sentences (61.4%)
- After (this run): 131 of 215 sentences (60.9%)
- All sessions in this eval: 1133 of 1805 sentences (62.8%)

## Screen failures after retries

- CHRG-117shrg52248 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg55794 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg55411 (yellen): 0 screen call(s) failed after retries
- CHRG-117shrg48918 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg52157 (yellen): 0 screen call(s) failed after retries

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
| D | CHRG-117shrg55411 | yellen | CHRG-117shrg55411-s00977 | yes | Position changed | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347) |

Catch rate: 2 of 4 (50.0%)

- A prior used: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- D prior used: "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." (CHRG-117shrg51633, 2021-06-16, page 16)

## Relation checks made in this eval (cached replay)

These rows come from the eval replays read from the call cache, not from fresh run 1. The check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.

| Session | Current sentence | Earlier kind | Current states view | Wording only | Relation | Earlier phrase | Earlier matched | Current phrase | Current matched | Final label |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00189 | view | true | false | revised | "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." | yes | "factors pushing inflation upward will linger well into next year." | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00222 | report | true | false | new_conditions | "do not really see price pressures" | yes | "price increases have spread much more broadly" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00259 | view | true | false | revised | "The test for raising interest rates is substantially higher" | yes | "the test that we have articulated I think clearly has been met now" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00267 | view | true | false | revised | "clearly temporary" | yes | "retire that word" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00317 | view | true | false | revised | "should help as well" | yes | "it has not happened" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00322 | view | true | false | revised | "trying to get back to" | yes | "not going right back to the same economy" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00371 | view | true | false | revised | "do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent" | yes | "threat of persistently higher inflation has grown" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00381 | view | true | false | revised | "I do not think that those effects should either be large or persistent" | yes | "right into the middle of next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00408 | view | true | false | revised | "continue to add accommodation" | yes | "wrapping up the taper" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00546 | view | false | false | revised | "continue to add accommodation, not subtract it" | yes | "yes" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00548 | view | true | false | revised | "continue to add accommodation" | yes | "now look at an economy that is very strong and inflationary pressures that are high" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00549 | view | true | false | revised | "not subtract it" | yes | "wrap up our purchases" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01025 | view | true | false | revised | "transitory or temporary" | yes | "sustained well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01171 | report | true | false | revised | "supply side restrictions" | yes | "not really a supply chain issue" | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00139 | view | true | false | revised | "prices moving up broadly" | yes | "price pressures have spread to a broad range" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00159 | view | true | false | revised | "highly accommodative" | yes | "tightened significantly" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00166 | view | true | false | new_conditions | "inflation will move back down over the course of next year" | yes | "Inflation has obviously surprised to the upside over the past year" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00286 | view | true | false | revised | "move patiently over time" | yes | "expeditious progress, toward higher rates" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00379 | view | true | false | revised | "accommodative" | yes | "restrictive policy" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00386 | view | true | false | revised | "will not go away overnight" | yes | "had been replaced, at least temporarily" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00399 | view | true | false | revised | "critical support" | yes | "did not pass judgment" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00562 | view | true | false | revised | "continue what we can do to support the economy" | yes | "Yes, while also giving the supply side time to recover" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00686 | view | true | false | unrelated | "appropriate to maintain the current target range for the Fed funds rate" | yes | "It was with the speed." | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00688 | view | true | false | revised | "move carefully and patiently" | yes | "make this move now and not wait" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00689 | view | true | false | new_conditions | "inflation will move back down over the course of next year, closer to our target" | yes | "inflation come in above target, over and over again" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00690 | view | true | false | revised | "move carefully and patiently and with a lot of advanced warning" | yes | "We thought it was appropriate and we did." | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00954 | view | false | false | new_conditions | "We do not expect" | yes | "prices went up a lot" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01015 | view | true | false | revised | "not tied to" | yes | "without strong demand" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01237 | view | true | false | new_conditions | "will likely remain so" | yes | "we do not have that" | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01239 | view | true | false | new_conditions | "inflation will move back down over the course of next year" | yes | "still way higher than it needs to be" | yes | no card |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00055 | view | true | false | revised | "fragile but rapid recovery" | yes | "robust recovery" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00495 | view | true | false | revised | "sustainable debt path" | yes | "not sustainable on the 75-year basis" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00976 | view | true | false | revised | "transitory influences" | yes | "what I was not anticipating" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00977 | view | true | false | revised | "transitory influences" | yes | "better term than ‘‘transitory.’’" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s01001 | view | true | false | revised | "fragile" | yes | "situation of strength" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00138 | view | true | false | revised | "expanding" | yes | "has not moved up" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00339 | view | true | false | revised | "large or persistent" | yes | "well above 2 percent" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00340 | view | true | false | revised | "A good problem to have." | yes | "not comfortable with that." | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00460 | view | true | false | revised | "it does not need to happen now" | yes | "we should not wait until the urgent need arises" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00811 | view | true | false | revised | "will be a temporary effect" | yes | "trying to understand whether it is something that will pass through fairly quickly or whether, in fact, we need to act" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00910 | report | true | false | unrelated | "people coming back into the labor market" | yes | "Labor force participation tends to lag" | yes | no card |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s01029 | view | true | false | unrelated | "does not need to happen now" | yes | "not getting involved in giving fiscal advice" | yes | no card |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s01224 | view | true | false | revised | "farther and farther from the kinds of inequality" | yes | "I think over time" | yes | Position changed |
| CHRG-117shrg52157:yellen | CHRG-117shrg52157-s00715 | report | false | false | new_conditions | "I have not had a detailed discussion" | yes | "We have discussed this" | yes | no card |
| CHRG-117shrg52157:yellen | CHRG-117shrg52157-s00717 | report | true | false | unrelated | "I have not had a detailed discussion" | yes | "I promise to do so quickly" | yes | no card |
| CHRG-117shrg52157:yellen | CHRG-117shrg52157-s01129 | report | true | false | new_conditions | "We do not have any facts at this point." | yes | "It is an illegal act" | yes | no card |
| synthetic:syn-r01 | syn-r01-s1 | view | true | false | revised | "clearly temporary" | yes | "no longer think that those things are clearly temporary" | yes | Position changed |
| synthetic:syn-r02 | syn-r02-s1 | view | true | false | revised | "expect that they will be transitory or temporary" | yes | "no longer expect that they will be transitory or temporary" | yes | Position changed |
| synthetic:syn-r03 | syn-r03-s1 | view | true | false | revised | "inflation is expected to drop back" | yes | "I no longer believe that it will come down" | yes | Position changed |
| synthetic:syn-r04 | syn-r04-s1 | view | true | false | revised | "does not seem likely that would result" | yes | "did result" | yes | Position changed |
| synthetic:syn-r05 | syn-r05-s1 | view | true | false | revised | "do not expect" | yes | "now expect" | yes | Position changed |
| synthetic:syn-r06 | syn-r06-s1 | view | true | false | revised | "temporary" | yes | "lasting" | yes | Position changed |
| synthetic:syn-r07 | syn-r07-s1 | view | true | false | revised | "transitory or temporary" | yes | "was a mistake" | yes | Position changed |
| synthetic:syn-r08 | syn-r08-s1 | view | true | false | revised | "this bout is temporary" | yes | "this bout has not proved temporary" | yes | Position changed |
| synthetic:syn-c02 | syn-c02-s1 | view | true | false | revised | "retire that word" | yes | "transitory or temporary" | yes | Position changed |
| synthetic:syn-c08 | syn-c08-s1 | view | true | false | revised | "retire that word" | yes | "transitory or temporary" | yes | Position changed |

## Synthetic cases: card label vs expected

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 2 | 6 | 0 |
| none | 0 | 1 | 7 |

Correct: 21 of 24 (synthetic cases evaluated in memory only; never exported to web/)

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
| syn-c08 | consistent | Position changed | changed | true | no |
| syn-u01 | none | Consistent with the record | consistent | true | no |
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
| control-powell-48918 | CHRG-117shrg48918 | powell | 6 | 3.44 | 1.74 |
| control-yellen-52157 | CHRG-117shrg52157 | yellen | 0 | 2.89 | 0.00 |

### control-powell-48918 (CHRG-117shrg48918, powell, 2021-07-15)

- Current: "However, the unemployment rate remains elevated in June, at 5.9 percent, and this figure understates the shortfall in employment, particularly as participation in the labor market has not moved up from the low rates that have prevailed for most of the past year." (CHRG-117shrg48918, 2021-07-15, page 6)
  Prior: "So the reason that unemployment does not go down further given the level of growth is really just that we see participation expanding." (CHRG-117shrg47083, 2021-03-24, page 11)
- Current: "This is a shock going through the system associated with reopening of the economy, and it has driven inflation well above 2 percent." (CHRG-117shrg48918, 2021-07-15, page 13)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "And, you know, of course, we are not comfortable with that." (CHRG-117shrg48918, 2021-07-15, page 13)
  Prior: "A good problem to have." (CHRG-117shrg44741, 2021-02-23, page 16)
- Current: "There is no evidence that there is, but you know, we should not wait until the urgent need arises." (CHRG-117shrg48918, 2021-07-15, page 17)
  Prior: "I think that we are going to need to do that, and that is going to need to happen, but it does not need to happen now." (CHRG-117shrg44741, 2021-02-23, page 23)
- Current: "I think we are experiencing a big uptick in inflation, bigger than many expected, bigger than certainly I expected, and we are trying to understand whether it is something that will pass through fairly quickly or whether, in fact, we need to act." (CHRG-117shrg48918, 2021-07-15, page 27)
  Prior: "That will be a temporary effect, and it will not really signal anything." (CHRG-117shrg44741, 2021-02-23, page 13)
- Current: "I think over time." (CHRG-117shrg48918, 2021-07-15, page 41)
  Prior: "You are getting farther and farther from the kinds of inequality that we focus on and, frankly, the ones that we can do anything about with our tools." (CHRG-117shrg44741, 2021-02-23, page 21)

### control-yellen-52157 (CHRG-117shrg52157, yellen, 2021-09-28)

- No Position changed cards.

## Position changed cards on the Nov 30, 2021 replay (CHRG-117shrg52248, powell, fresh run 1)

Count: 12

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to." (CHRG-117shrg44741, 2021-02-23, page 23)
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13)
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)

## Comparison: task 004, task 004b, task 004c, task 004d, task 004e, task 005, this run

Task 004, task 004b, task 004c, task 004d, task 004e and task 005 values are taken from git history of the report (`data/evals/report.md`; the committed report and results supply those columns). Task 005b values come from `data/evals/results.json` as it stood before this run. This run (005c) values come from this eval run, with the Nov 30, 2021 replay figures from fresh run 1. Neither task 004 nor task 004b had the call cache, so their cached calls are 0.

The relation check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.

p50 ms to card, p95 ms to card, the share of cards that appeared before the answer ended and escalation for this run come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-17. Latency is not estimated for cached calls.

| Metric | Task 004 | Task 004b | Task 004c | Task 004d | Task 004e | Task 005 | This run (005b) | This run (005c) |
|---|---|---|---|---|---|---|---|---|
| Catch rate | 1 of 4 (25.0%) | 2 of 4 (50.0%) | 0 of 4 (0.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Synthetic correct | 23 of 24 | 19 of 24 | 21 of 24 | 22 of 24 | 22 of 24 | 22 of 24 | 21 of 24 | 21 of 24 |
| Position changed cards, control-powell-48918 | 3 | 7 | 1 | 5 | 5 | 5 | 6 | 6 |
| Position changed cards, control-yellen-52157 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| Position changed cards, Nov 30, 2021 replay (fresh run 1) | 8 | 15 | 0 | 18 | 16 | 12 | 12 | 12 |
| Escalation rate, Nov 30, 2021 replay (fresh run 1) | 141 of 215 sentences (65.6%) | 128 of 215 sentences (59.5%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) | 126 of 215 sentences (58.6%) | 132 of 215 sentences (61.4%) | 131 of 215 sentences (60.9%) |
| p50 ms to card (fresh run 1) | 2547 | 8807 | 9086 | null | 10387 | 9330 | 5258 | 5658 |
| p95 ms to card (fresh run 1) | 7332 | 17082 | 21603 | null | 24615 | 28896 | 12813 | 12725 |
| Tokens (eval, all sessions + synthetic) | 4365216 | 11244793 | 9142340 | 101706 | 106228 | 233695 | 3728927 | 0 |
| Calls (eval, all sessions + synthetic) | 3401 | 4285 | 4037 | 4045 | 4083 | 4064 | 3284 | 3272 |
| Calls cached (eval) | 0 | 0 | 497 | 3951 | 4005 | 3938 | 2403 | 3272 |
| Calls uncached (eval) | 3401 | 4285 | 3540 | 94 | 78 | 126 | 881 | 0 |
| Sum of usage.cost (eval, all sessions + synthetic) | 3.4291047750000008 | 10.199053379999992 | 8.882569244999997 | 0.099166935 | 0.10271478499999999 | 0.21002528999999995 | 3.787350035 | 0 |

In this eval all 3272 calls were served from the call cache, so the eval-wide token and `usage.cost` totals are 0 by design; fresh run 1 made 397 uncached calls with 877176 tokens and `usage.cost` 0.8433711099999996, as shown in the Web replay section.

Compared plainly with task 005b (p50 5258 ms, p95 12813 ms, 81 cards, 12 Position changed, catches 2 of 4, synthetic 21 of 24, controls 6 and 0): p50 ms to card: 5258 to 5658 (regression, +400); p95 ms to card: 12813 to 12725 (improvement, -88); cards on the Nov 30 fresh run 1: 81 to 79 (improvement, -2); Position changed cards on the Nov 30 fresh run 1: unchanged at 12; catches: unchanged at 2; synthetic correct: unchanged at 21; control-powell-48918 Position changed cards: unchanged at 6; control-yellen-52157 Position changed cards: unchanged at 0. No prompt, maxTokens, retrieval, screen, judge or check was tuned to recover any case.

## Comparison with previous run

Previous run generated: 2026-12-17T23:00:36.777Z
This run generated: 2026-12-17T23:26:01.999Z

| Metric | Previous | This run |
|---|---|---|
| Catch rate | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Escalation, Nov 30, 2021 replay (fresh run 1) | 132 of 215 sentences (61.4%) | 131 of 215 sentences (60.9%) |
| Escalation, all sessions | 1134 of 1805 sentences (62.8%) | 1133 of 1805 sentences (62.8%) |
| Position changed cards, control-powell-48918 | 6 | 6 |
| Position changed cards per simulated hour, control-powell-48918 | 1.74 | 1.74 |
| Position changed cards, control-yellen-52157 | 0 | 0 |
| Position changed cards per simulated hour, control-yellen-52157 | 0.00 | 0.00 |
| Prompt tokens (eval, all sessions + synthetic) | 1667830 | 0 |
| Completion tokens (eval, all sessions + synthetic) | 2061097 | 0 |
| Total tokens (eval, all sessions + synthetic) | 3728927 | 0 |
| Calls (eval, all sessions + synthetic) | 3284 | 3272 |

### Synthetic confusion table

Previous run:

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 2 | 6 | 0 |
| none | 0 | 1 | 7 |

This run:

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 2 | 6 | 0 |
| none | 0 | 1 | 7 |

Synthetic correct: previous 21 of 24; this run 21 of 24

## Metrics

Latency and answer-timing below come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-17. Latency is not estimated for cached calls.
- p50 ms to card (fresh run 1): 5658
- p95 ms to card (fresh run 1): 12725
- Cards that appeared before the answer ended: 52 of 79 timed cards (65.8%)
- Tokens (eval, all sessions + synthetic): prompt 0, completion 0, total 0
- Calls (eval, all sessions + synthetic): 3272 (cached 3272, uncached 0)
- Sum of usage.cost (eval, all sessions + synthetic): 0
- Models served (eval, all sessions + synthetic): deepseek-v4p1-flash-1214-ultrafast (3247), glm-5p3 (24), glm-5p3-flash (1)

## Time to card: queue vs work

Time to card is measured from when a sentence is handed to the pipeline. Before this task `ms` for a call was started before the semaphore acquire, so it included queue wait; it is now started after the acquire and covers only the HTTP call. `msToCard` still includes queue wait, and `msToCardWork` is `msToCard` minus the queue wait of the calls made before the card existed. In this run the replay used 8 workers against a semaphore of 8, so no call waited and both columns are the same. Both are from the uncached fresh replay of the Nov 30, 2021 replay; cached calls are excluded.

| Measure | Including queue | Work only, queue excluded |
|---|---|---|
| p50 ms to card | 5658 | 5658 |
| p95 ms to card | 12725 | 12725 |
| Cards before the answer ended | 52 of 79 (65.8%) | 52 of 79 (65.8%) |

## Per-stage timing

Per-stage `ms` and per-event `queueMs` from the same uncached fresh replay. Retrieval and the gate make no model call, so they are timed with `performance.now()`.

| Stage | Median ms | p95 ms | TTFT p50 ms | TTFT p95 ms | Median completion tokens |
|---|---|---|---|---|---|
| screen | 792 | 1330 | 588 | 799 | 196 |
| retrieval | 6 | 9 | - | - | - |
| judge | 3399 | 9243 | 647 | 950 | 2737 |
| check | 1278 | 2392 | - | - | 667 |
| gate | 1 | 2 | - | - | - |
| queue | 0 | 0 | - | - | - |
| other | 2 | 7 | - | - | - |

Each model stage row uses the record of the attempt that parsed. The per-event `attempts`, `msAll`, `tokensAll`, `costAll` and `retryWaitMs` fields cover every attempt of that stage, including failed parse attempts and the 1.5 s waits between screen retries. `residualMs` is `msToCard` minus every stage's `msAll`, every stage's `retryWaitMs`, retrieval time and gate time. In this run the median of `residualMs` is 2 ms and p95 is 7 ms (row `other` above). What remains is JavaScript scheduling and loop overhead between timed stages plus any semaphore queue wait; no model call or timed stage is left out.

TTFT is the time from the request start to the first streaming chunk that carries content or reasoning text, measured on uncached calls of the fresh replay. Median completion tokens is the median of the parsed attempt's completion tokens for that stage.

## Streaming probe

Generated: 2026-12-17T23:16:01.674Z. Model requested: `auto`. Source replay: `data/replays/CHRG-117shrg52248-powell-fresh.json`. The first 6 events of the fresh replay for screen requests, and the first 2 escalated events with a judge result for judge requests.

| Kind | Sentence | Status | Final chunk usage | Usage cost | stream_options | Served model | TTFT ms | Total ms | Parsed | Shape ok |
|---|---|---|---|---|---|---|---|---|---|---|
| screen | CHRG-117shrg52248-s00173 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 776 | 786 | yes | yes |
| screen | CHRG-117shrg52248-s00174 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 687 | 1006 | yes | yes |
| screen | CHRG-117shrg52248-s00175 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 820 | 1042 | yes | yes |
| screen | CHRG-117shrg52248-s00176 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 572 | 815 | yes | yes |
| screen | CHRG-117shrg52248-s00177 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 679 | 931 | yes | yes |
| screen | CHRG-117shrg52248-s00178 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 510 | 722 | yes | yes |
| judge | CHRG-117shrg52248-s00174 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 762 | 1841 | yes | yes |
| judge | CHRG-117shrg52248-s00176 | 200 | yes | yes | include_usage | deepseek-v4p1-flash-1214-ultrafast | 724 | 4330 | yes | yes |

Summary: completed 8 of 8; usage cap reached: no; all HTTP 200: yes; every request carried usage with cost: yes; every request carried the served model: yes; every content parsed as the same JSON shape: yes.

Streaming adopted for every `chat` call: all 8 requests returned 200, every one carried `usage` with `cost` and the served model, and every content parsed. `ttftMs` is now recorded on every uncached call.

## Cost in the metrics

`totalCost` is the sum of `usage.cost` over the run's calls, `costPerHearingHour` divides it by the replay timeline duration (the real hearing video length, clock "video-length"), and `costPerCard` divides it by the number of cards. Each is null if any call in the run had no `usage.cost`.

- totalCost: 0.8433711099999996
- costPerHearingHour: 0.3044618703313635
- costPerCard: 0.010675583670886071
- Timeline: clock video-length, duration 9972.1386875 s, scale factor 0.6731927394148454, source: Audio duration printed by scripts/media/transcribe.py for the Senate Banking Committee video of the Nov 30, 2021 hearing (banking113021), media workflow run 50027643803, log line 'segments 1674 duration 9972.1386875'.

- Replay usageSavings before: 19.287672423, after: 19.287672423, delta: 0 (the before and after totals did not move within one run).

## Per-session summary (eval replays from cache)

These rows come from the eval replays read from the call cache, not from fresh run 1. The CHRG-117shrg52248 row can therefore differ from fresh run 1 in the Web replay section.

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Screen failures | Tokens | Calls | Cached calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 131 | 60.9% | 78 | 0 | 0 | 379 | 379 | 0 |
| CHRG-117shrg55794 | powell | 508 | 330 | 65.0% | 149 | 0 | 0 | 914 | 914 | 0 |
| CHRG-117shrg55411 | yellen | 396 | 233 | 58.8% | 96 | 0 | 0 | 698 | 698 | 0 |
| CHRG-117shrg48918 | powell | 429 | 287 | 66.9% | 129 | 0 | 0 | 783 | 783 | 0 |
| CHRG-117shrg52157 | yellen | 257 | 152 | 59.1% | 58 | 0 | 0 | 443 | 443 | 0 |

## Judge and check token limits

- Judge: 129 requests rebuilt from the 005 fresh replay; 126 matched cached responses in `data/cache/nexus` (3 had no cached response for the rebuilt body and were skipped, no API calls). 221 attempts, 95 ended with `finishReason` "length", 126 parsed. Parsed completion tokens: min 490, p50 2370, p95 5678, p98 7427, max 9524. Chosen first-attempt maxTokens: 9600 (smallest of 4800, 9600, 19200 at least p98). The fresh replay's own final parsed completion tokens across 129 calls have p98 8961 and max 10199, which selects the same limit. The retry ladder after the first attempt is unchanged.
- Check: 25 requests rebuilt from the 005 fresh replay; 16 matched cached responses in `data/cache/nexus` (9 had no cached response for the rebuilt body and were skipped, no API calls). 30 attempts, 14 ended with `finishReason` "length", 16 parsed. Parsed completion tokens: min 372, p50 750, p95 1748, p98 1748, max 1748. Chosen first-attempt maxTokens: 2400 (smallest of 1200, 2400, 4800 at least p98). The fresh replay's own final parsed completion tokens across 25 calls have p98 2165 and max 2165, which selects the same limit. The retry ladder after the first attempt is unchanged.

The fresh replay responses themselves were not in the cache, so requests were rebuilt from the replay events and matched by exact request body hash against the cached responses from the eval runs; the missing bodies are the events whose cached screen or judge response differed from the fresh replay response.

## Probe: reasoning_effort low on judge requests

Generated: 2026-12-17T22:51:39.288Z. Model requested: `auto`. Judge maxTokens: 9600. Judge requests whose 005 fresh replay events produced cards; the 005 fresh replay has 17 Position changed cards, so 16 of them were taken in replay order under the 16-request cap.

| Sentence | Card label | As-is status | Low status | As-is model | Low model | As-is tokens | Low tokens | As-is ms | Low ms | As-is finish | Low finish | As-is empty | Low empty | As-is parsed | Low parsed | primaryChangedId match |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248-s00177 | Position changed | 200 | 200 | glm-5p3 | deepseek-v4p1-flash-1214-ultrafast | 976 | 1385 | 8723 | 1982 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00189 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6063 | 5795 | 5782 | 7306 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00264 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 4367 | 1433 | 5888 | 2272 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00267 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 2634 | 2300 | 2698 | 2644 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00317 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 5016 | 2822 | 6590 | 4126 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00322 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 2676 | 1594 | 3076 | 2482 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00371 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 4031 | 3574 | 4726 | 3717 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00373 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6201 | 2137 | 6443 | 2559 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00374 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 3308 | 2649 | 3676 | 3365 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00379 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 5235 | 3736 | 6283 | 4454 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00381 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 3716 | 3397 | 5792 | 3697 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00408 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 7494 | 2105 | 9883 | 2736 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00544 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 8109 | 4461 | 9712 | 4600 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00545 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6747 | 2820 | 6584 | 3613 | stop | stop | no | no | yes | yes | no |
| CHRG-117shrg52248-s00549 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6376 | 5553 | 5830 | 5580 | stop | stop | no | no | yes | yes | yes |
| CHRG-117shrg52248-s00952 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 4456 | 2724 | 4282 | 2961 | stop | stop | no | no | yes | yes | yes |

Summary: completed 16 of 16; usage cap reached: no; low all HTTP 200: yes; low all parsed: yes; as-is all parsed: yes; median completion tokens as-is 4736, low 2772, drop 41.5%; primaryChangedId matched 9 of 16.

Not adopted for the judge and the check: primaryChangedId matched in only 9 of 16.

## Web replay (uncached run)

- Run date: 2026-12-17 (generated 2026-12-17T23:19:20.879Z)
- Source file: `data/replays/CHRG-117shrg52248-powell-fresh.json`
- Concurrency: 8
- Calls: 397 (cached 0, uncached 397)
- Escalation: 131 of 215 sentences (60.9%)
- Timeline: clock video-length, duration 9972.1386875 s, scale factor 0.6731927394148454
- p50 ms to card: 5658 including queue, 5658 work only, queue excluded
- p95 ms to card: 12725 including queue, 12725 work only, queue excluded
- Cards that appeared before the answer ended: 52 of 79 timed cards (65.8%) including queue; 52 of 79 (65.8%) work only
- Sum of `usage.cost`: 0.8433711099999996
- Cost per hour of hearing video: 0.3044618703313635
- Cost per card: 0.010675583670886071
- Queue wait: median 0 ms, p95 0 ms per event (8 workers against a semaphore of 8 means no call waited for a slot in this run)
- Models served: deepseek-v4p1-flash-1214-ultrafast (394), glm-5p3 (3)
- Card for "I think it is probably a good time to retire that word" against "So—and we think that those things are clearly temporary." (Jul 15, 2021): present, `msToCard` 7031

### Position changed cards (12)

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
  `msToCard`: 8255; `msToCardWork`: 8255; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "In the range of 6 to 7 percent." Today you say GDP appears on track to grow about 5 percent in 2021—what changed in your assessment?"
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 21650; `msToCardWork`: 21650; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "In your 2021-03-24 testimony you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Today you say factors pushing inflation upward will linger well into next year. How do you reconcile those statements?"
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 12452; `msToCardWork`: 12452; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24 you said, "We expect that they will be transitory or temporary." On 2021-11-30 you said the word "transitory" has different meanings to different people—which meaning did you intend in March, and are you retiring that characterization?"
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
  `msToCard`: 7031; `msToCardWork`: 7031; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you said, 'So—and we think that those things are clearly temporary.' Now that you say it is time to retire that word, what exactly do you mean by 'transitory' and which inflation drivers are no longer temporary?"
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
  `msToCard`: 25968; `msToCardWork`: 25968; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you told the Committee, 'It is also schools reopening in the fall, which should help as well.' Now that schools have reopened and the expected increase in labor supply has not happened, what does that failure tell us about the actual barriers keeping people out of the labor force, and what role if any should the Fed's policy framework play in responding to it?"
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to." (CHRG-117shrg44741, 2021-02-23, page 23)
  `msToCard`: 8324; `msToCardWork`: 8324; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I was answering the question about the precrisis trend, which is what we are trying to get back to." Today you say we are not going right back to the same economy—are you abandoning the goal of returning to the pre-crisis trend, or are you distinguishing the trend from the composition of the economy?"
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 7883; `msToCardWork`: 7883; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24 you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Given your statement today that the threat of persistently higher inflation has grown, do you still expect those effects to be transitory or temporary?"
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 8568; `msToCardWork`: 8568; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." How do you reconcile that with your expectation today that inflation pressures will linger into the middle of next year?"
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 7465; `msToCardWork`: 7465; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Today you say it is appropriate to consider wrapping up the taper a few months sooner—what changed?"
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13)
  `msToCard`: 11676; `msToCardWork`: 11676; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24 you said, "You know, a bottleneck by definition is temporary as the supply side adjusts." Now you say you missed inflation because you did not predict the supply-side problems; how do you reconcile those?"
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 6902; `msToCardWork`: 6902; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-09-28, you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Now you say it is appropriate to discuss wrapping up purchases a few months earlier. Which is it?"
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 11269; `msToCardWork`: 11269; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "You said on 2021-03-24, "We expect that they will be transitory or temporary." Do you still stand by that characterization now that you say inflationary pressures are sustained well into next year?"

### Cards that were Position changed in the previous fresh run and are not now

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Old prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg47083-s00421 to CHRG-117shrg47083-s00420 (a different earlier sentence), so the old prior quote is no longer the card prior; the sentence still has a Position changed card against the new prior New outcome: card (Position changed).
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Old prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg44741-s00441 to null the check did not run in this fresh run New outcome: card (Consistent with the record).
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Old prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg48918-s00144 to CHRG-117shrg47083-s00350 (a different earlier sentence), so the old prior quote is no longer the card prior; the sentence still has a Position changed card against the new prior New outcome: card (Position changed).

New Position changed cards in this fresh run that were not Position changed cards in the previous fresh run:

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13)

## Run-to-run spread (three fresh runs, Nov 30, 2021)

| Metric | Run 1 | Run 2 | Run 3 | Min | Max | Median |
|---|---|---|---|---|---|---|
| Sentences sent to the judge (escalated) | 131 (131 returned a judge result) | 128 (128 returned a judge result) | 131 (131 returned a judge result) | 128 | 131 | 131 |
| Cards | 79 | 77 | 78 | 77 | 79 | 78 |
| Position changed cards | 12 | 13 | 11 | 11 | 13 | 12 |
| p50 ms to card | 5658 | 5163 | 5733 | 5163 | 5733 | 5658 |
| p95 ms to card | 12725 | 22186 | 12159 | 12159 | 22186 | 12725 |
| Cards before the answer ended (count; of cards timed) | 52 of 79 | 54 of 77 | 52 of 78 | 52 | 54 | 52 |
| Calls | 397 | 383 | 379 | 379 | 397 | 383 |
| Sum of `usage.cost` | 0.8433711099999996 | 0.8464171499999996 | 0.8274825099999995 | 0.8274825099999995 | 0.8464171499999996 | 0.8433711099999996 |
| Models served | deepseek-v4p1-flash-1214-ultrafast (394), glm-5p3 (3) | deepseek-v4p1-flash-1214-ultrafast (379), glm-5p3 (4) | deepseek-v4p1-flash-1214-ultrafast (376), glm-5p3 (3) | n/a | n/a | n/a |

### Position changed cards across the three runs

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to." (CHRG-117shrg44741, 2021-02-23, page 23)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 3 of 3 runs (run 1, 2, 3)
- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
  Produced by 2 of 3 runs (run 1, 2)
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 2 of 3 runs (run 1, 2)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13)
  Produced by 1 of 3 runs (run 1)
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  Produced by 1 of 3 runs (run 2)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "The sense of it, though, really is that there will be a little bit slower growth and maybe some modest upward pressure on prices of those goods, but that should be something that is temporary." (CHRG-117shrg47083, 2021-03-24, page 13)
  Produced by 1 of 3 runs (run 2)
- Current: "Well, first of all, the test that we have articulated I think clearly has been met now." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "The test for raising interest rates is substantially higher." (CHRG-117shrg52157, 2021-09-28, page 10)
  Produced by 1 of 3 runs (run 3)
- Current: "And remembering that every dollar of asset purchases does increase accommodation, we now look at an economy that is very strong and inflationary pressures that are high." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  Produced by 1 of 3 runs (run 3)

## Screen vs every sentence to the judge (Nov 30, 2021)

Comparison of the screened fresh run 1 (`data/replays/CHRG-117shrg52248-powell-fresh.json`) against the no-screen fresh run (`data/replays/CHRG-117shrg52248-powell-noscreen-fresh.json`), both for CHRG-117shrg52248 (powell, Nov 30, 2021). The no-screen run completed 215 sentences with no HTTP 402. The earlier comparison (Dec 17, before task 005) found the no-screen run cost 1.20x the screened run; this one replaces it.

| Metric | Screened run | No-screen run |
|---|---|---|
| Run date | 2026-12-17 (generated 2026-12-17T23:19:20.879Z) | 2026-12-17 (generated 2026-12-17T23:25:01.469Z) |
| Calls | 397 (0 cached) | 232 (0 cached) |
| Prompt tokens | 373803 | 429178 |
| Completion tokens | 503373 | 563510 |
| Total tokens | 877176 | 992688 |
| Sum of `usage.cost` | 0.8433711099999996 | 1.0053199999999995 |
| Sentences sent to the judge (escalated) | 131 (131 returned a judge result) | 215 (215 returned a judge result) |
| p50 ms to card | 5658 | 4364 |
| p95 ms to card | 12725 | 8944 |
| Cards that appeared before the answer ended out of cards timed | 52 of 79 | 63 of 88 |
| Cards by label | Consistent with the record: 67; Position changed: 12 | Consistent with the record: 79; Position changed: 9 |
| Models served with counts | deepseek-v4p1-flash-1214-ultrafast (394), glm-5p3 (3) | deepseek-v4p1-flash-1214-ultrafast (228), glm-5p3 (4) |

Ratio of no-screen to screened: calls 0.584 (232/397), total tokens 1.132 (992688/877176), `usage.cost` 1.192 (1.0053199999999995/0.8433711099999996).

The no-screen run used the full canonical topic list (23 topics) for retrieval because there is no screen to supply topics.

### Position changed cards in only one of the two runs

The card for "I think it is probably a good time to retire that word and try to explain more clearly what we mean." against "So—and we think that those things are clearly temporary." does not appear in the no-screen run (`msToCard` null); in the screened run it is present with `msToCard` 7031. In the no-screen run that sentence was sent to the judge, which returned no primary changed id.

Only in the screened run (7 cards):

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248-s00189)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent."
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248-s00264)
  Prior: "We expect that they will be transitory or temporary."
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248-s00267)
  Prior: "So—and we think that those things are clearly temporary."
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248-s00322)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to."
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248-s00371)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent."
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248-s00544)
  Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts."
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248-s01025)
  Prior: "We expect that they will be transitory or temporary."

Only in the no-screen run (4 cards):

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248-s00189)
  Prior: "Inflation is elevated and will likely remain so in coming months before moderating."
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248-s00379)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do."
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248-s00544)
  Prior: "The sense of it, though, really is that there will be a little bit slower growth and maybe some modest upward pressure on prices of those goods, but that should be something that is temporary."
- Current: "It is not really a supply chain issue, mostly, but some of it is." (CHRG-117shrg52248-s01171)
  Prior: "It is certainly one of the major factors."

CHRG-117shrg52248-s00189, CHRG-117shrg52248-s00544 appear in both runs but against different prior quotes, so the cards are each listed as appearing in only one run.
