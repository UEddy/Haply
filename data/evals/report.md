# Eval report

Generated: 2026-12-17T23:00:36.777Z
Model requested on every call: `auto`
Cached calls in this run: 2403 of 3284

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 126 of 215 sentences (58.6%)
- After (this run): 132 of 215 sentences (61.4%)
- All sessions in this eval: 1134 of 1805 sentences (62.8%)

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
| B | CHRG-117shrg52248 | powell | CHRG-117shrg52248-s00544 | no | Position changed | CHRG-117shrg48918 2021-07-15 p.6 (CHRG-117shrg48918-s00144) [not an accepted prior] |
| C | CHRG-117shrg55794 | powell | CHRG-117shrg55794-s00166 | no | Consistent with the record | none |
| D | CHRG-117shrg55411 | yellen | CHRG-117shrg55411-s00977 | yes | Position changed | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347) |

Catch rate: 2 of 4 (50.0%)

- A prior used: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- B prior used: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
- D prior used: "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." (CHRG-117shrg51633, 2021-06-16, page 16)

## Relation checks made in this run

The check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.

| Session | Current sentence | Earlier kind | Current states view | Wording only | Relation | Earlier phrase | Earlier matched | Current phrase | Current matched | Final label |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00177 | view | true | false | revised | "6 to 7 percent" | yes | "about 5 percent in 2021" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00189 | view | true | false | revised | "transitory or temporary" | yes | "linger well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00222 | report | true | false | new_conditions | "do not really see price pressures" | yes | "spread much more broadly in the recent few months" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00267 | view | true | false | revised | "clearly temporary" | yes | "retire that word" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00317 | view | true | false | revised | "should help as well" | yes | "it has not happened" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00322 | view | true | false | revised | "what we are trying to get back to" | yes | "not going right back to the same economy" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00371 | view | true | false | revised | "We do not expect" | yes | "threat of persistently higher inflation has grown" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00379 | view | true | false | revised | "not think that those effects should either be large or persistent" | yes | "through the middle of next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00381 | view | true | false | revised | "not think that those effects should either be large or persistent" | yes | "right into the middle of next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00408 | view | true | false | revised | "add accommodation" | yes | "wrapping up the taper" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00544 | view | true | false | revised | "should partially reverse" | yes | "did not predict the supply side problems" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00546 | view | false | false | revised | "continue to add accommodation, not subtract it, until well into the middle of next year" | yes | "so yes" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00547 | report | false | false | new_conditions | "We saw that" | yes | "since the last meeting" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00548 | view | true | false | new_conditions | "continue to add accommodation" | yes | "we now look at an economy that is very strong and inflationary pressures that are high" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00549 | view | true | false | revised | "continue to add accommodation, not subtract it, until well into the middle of next year" | yes | "wrap up our purchases a few months earlier" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00949 | view | true | false | unrelated | "continue to add accommodation" | yes | "continue to support the economy" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00951 | report | true | false | new_conditions | "do not see now" | yes | "inflationary pressures are high" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01016 | view | true | false | unrelated | "that should be something that is temporary" | yes | "It is hard to model something that is nonlinear" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01025 | view | true | false | revised | "transitory or temporary" | yes | "sustained well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01171 | report | true | false | revised | "supply side restrictions that are so much at the heart of the inflation we are seeing" | yes | "not really a supply chain issue, mostly" | yes | no card |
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

## Position changed cards on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

Count: 12

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to." (CHRG-117shrg44741, 2021-02-23, page 23)
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)

## Comparison: task 004, task 004b, task 004c, task 004d, task 004e, task 005, this run

Task 004, task 004b, task 004c, task 004d and task 004e values are taken from git history of the report at HEAD (`data/evals/report.md`, whose previous-run column records task 004; `data/evals/results.json` and the committed replay file supply the task 004 p50, p95, `usage.cost` and Nov 30 replay card count, and the task 004b Nov 30 replay card count comes from the committed replay file; the committed report and results supply the task 004c, task 004d and task 004e values). Task 005 values come from `data/evals/results.json` as it stood before this run. Neither task 004 nor task 004b had the call cache, so their cached calls are 0.

The relation check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.

p50 ms to card, p95 ms to card, the share of cards that appeared before the answer ended and escalation for this run come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-17. Latency is not estimated for cached calls.

| Metric | Task 004 | Task 004b | Task 004c | Task 004d | Task 004e | Task 005 | This run (005b) |
|---|---|---|---|---|---|---|---|
| Catch rate | 1 of 4 (25.0%) | 2 of 4 (50.0%) | 0 of 4 (0.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Synthetic correct | 23 of 24 | 19 of 24 | 21 of 24 | 22 of 24 | 22 of 24 | 22 of 24 | 21 of 24 |
| Position changed cards, control-powell-48918 | 3 | 7 | 1 | 5 | 5 | 5 | 6 |
| Position changed cards, control-yellen-52157 | 0 | 1 | 0 | 1 | 0 | 0 | 0 |
| Position changed cards, Nov 30, 2021 replay | 8 | 15 | 0 | 18 | 16 | 12 | 12 |
| Escalation rate, Nov 30, 2021 replay | 141 of 215 sentences (65.6%) | 128 of 215 sentences (59.5%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) | 126 of 215 sentences (58.6%) | 132 of 215 sentences (61.4%) |
| p50 ms to card | 2547 | 8807 | 9086 | null | 10387 | 9330 | 5258 |
| p95 ms to card | 7332 | 17082 | 21603 | null | 24615 | 28896 | 12813 |
| Tokens | 4365216 | 11244793 | 9142340 | 101706 | 106228 | 233695 | 3728927 |
| Calls (total) | 3401 | 4285 | 4037 | 4045 | 4083 | 4064 | 3284 |
| Calls cached | 0 | 0 | 497 | 3951 | 4005 | 3938 | 2403 |
| Calls uncached | 3401 | 4285 | 3540 | 94 | 78 | 126 | 881 |
| Sum of usage.cost | 3.4291047750000008 | 10.199053379999992 | 8.882569244999997 | 0.099166935 | 0.10271478499999999 | 0.21002528999999995 | 3.787350035 |

## Comparison with previous run

Previous run generated: 2026-12-17T22:43:53.490Z
This run generated: 2026-12-17T23:00:36.777Z

| Metric | Previous | This run |
|---|---|---|
| Catch rate | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Escalation, Nov 30, 2021 replay | 126 of 215 sentences (58.6%) | 132 of 215 sentences (61.4%) |
| Escalation, all sessions | 1128 of 1805 sentences (62.5%) | 1134 of 1805 sentences (62.8%) |
| Position changed cards, control-powell-48918 | 5 | 6 |
| Position changed cards per simulated hour, control-powell-48918 | 1.45 | 1.74 |
| Position changed cards, control-yellen-52157 | 0 | 0 |
| Position changed cards per simulated hour, control-yellen-52157 | 0.00 | 0.00 |
| Prompt tokens | 103629 | 1667830 |
| Completion tokens | 130066 | 2061097 |
| Total tokens | 233695 | 3728927 |
| Calls | 4064 | 3284 |

### Synthetic confusion table

Previous run:

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 2 | 6 | 0 |
| none | 0 | 0 | 8 |

This run:

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 2 | 6 | 0 |
| none | 0 | 1 | 7 |

Synthetic correct: previous 22 of 24; this run 21 of 24

## Metrics

Latency and answer-timing below come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-17. Latency is not estimated for cached calls.
- p50 ms to card: 5258
- p95 ms to card: 12813
- Cards that appeared before the answer ended: 54 of 81 timed cards (66.7%)
- Tokens: prompt 1667830, completion 2061097, total 3728927
- Calls: 3284 (cached 2403, uncached 881)
- Sum of usage.cost: 3.787350035
- Models served: deepseek-v4p1-flash-1214-ultrafast (3254), glm-5p3 (29), glm-5p3-flash (1)

## Time to card: queue vs work

Time to card is measured from when a sentence is handed to the pipeline. Before this task `ms` for a call was started before the semaphore acquire, so it included queue wait; it is now started after the acquire and covers only the HTTP call. `msToCard` still includes queue wait, and `msToCardWork` is `msToCard` minus the queue wait of the calls made before the card existed. In this run the replay used 8 workers against a semaphore of 8, so no call waited and both columns are the same. Both are from the uncached fresh replay of the Nov 30, 2021 replay; cached calls are excluded.

| Measure | Including queue | Work only, queue excluded |
|---|---|---|
| p50 ms to card | 5258 | 5258 |
| p95 ms to card | 12813 | 12813 |
| Cards before the answer ended | 54 of 81 (66.7%) | 54 of 81 (66.7%) |

## Per-stage timing

Per-stage `ms` and per-event `queueMs` from the same uncached fresh replay. Retrieval and the gate make no model call, so they are timed with `performance.now()`.

| Stage | Median ms | p95 ms |
|---|---|---|
| screen | 788 | 1355 |
| retrieval | 6 | 9 |
| judge | 3250 | 9452 |
| check | 1240 | 2519 |
| gate | 1 | 2 |
| queue | 0 | 0 |
| other | 2 | 6 |

Each model stage row uses the record of the attempt that parsed. The per-event `attempts`, `msAll`, `tokensAll`, `costAll` and `retryWaitMs` fields cover every attempt of that stage, including failed parse attempts and the 1.5 s waits between screen retries. `residualMs` is `msToCard` minus every stage's `msAll`, every stage's `retryWaitMs`, retrieval time and gate time. In this run the median of `residualMs` is 2 ms and p95 is 6 ms (row `other` above). What remains is JavaScript scheduling and loop overhead between timed stages plus any semaphore queue wait; no model call or timed stage is left out.

## Cost in the metrics

`totalCost` is the sum of `usage.cost` over the run's calls, `costPerHearingHour` divides it by the replay timeline duration (the real hearing video length, clock "video-length"), and `costPerCard` divides it by the number of cards. Each is null if any call in the run had no `usage.cost`.

- totalCost: 0.8924928750000002
- costPerHearingHour: 0.3221951128725716
- costPerCard: 0.011018430555555557
- Timeline: clock video-length, duration 9972.1386875 s, scale factor 0.6731927394148454, source: Audio duration printed by scripts/media/transcribe.py for the Senate Banking Committee video of the Nov 30, 2021 hearing (banking113021), media workflow run 50027643803, log line 'segments 1674 duration 9972.1386875'.

- Replay usageSavings before: 19.287672423, after: 19.287672423, delta: 0 (the before and after totals did not move within one run).

## Per-session summary

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Screen failures | Tokens | Calls | Cached calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 132 | 61.4% | 81 | 0 | 0 | 391 | 391 | 0 |
| CHRG-117shrg55794 | powell | 508 | 330 | 65.0% | 149 | 0 | 1152236 | 914 | 647 | 1.1781154450000002 |
| CHRG-117shrg55411 | yellen | 396 | 233 | 58.8% | 96 | 0 | 853614 | 698 | 498 | 0.8517852150000003 |
| CHRG-117shrg48918 | powell | 429 | 287 | 66.9% | 129 | 0 | 1099630 | 783 | 526 | 1.1351116749999999 |
| CHRG-117shrg52157 | yellen | 257 | 152 | 59.1% | 58 | 0 | 544655 | 443 | 302 | 0.525070525 |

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

- Run date: 2026-12-17 (generated 2026-12-17T22:53:30.519Z)
- Source file: `data/replays/CHRG-117shrg52248-powell-fresh.json`
- Concurrency: 8
- Calls: 391 (cached 0, uncached 391)
- Escalation: 132 of 215 sentences (61.4%)
- Timeline: clock video-length, duration 9972.1386875 s, scale factor 0.6731927394148454
- p50 ms to card: 5258 including queue, 5258 work only, queue excluded
- p95 ms to card: 12813 including queue, 12813 work only, queue excluded
- Cards that appeared before the answer ended: 54 of 81 timed cards (66.7%) including queue; 54 of 81 (66.7%) work only
- Sum of `usage.cost`: 0.8924928750000002
- Cost per hour of hearing video: 0.3221951128725716
- Cost per card: 0.011018430555555557
- Queue wait: median 0 ms, p95 0 ms per event (8 workers against a semaphore of 8 means no call waited for a slot in this run)
- Models served: deepseek-v4p1-flash-1214-ultrafast (383), glm-5p3 (8)
- Card for "I think it is probably a good time to retire that word" against "So—and we think that those things are clearly temporary." (Jul 15, 2021): present, `msToCard` 6218

### Position changed cards (12)

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
  `msToCard`: 10774; `msToCardWork`: 10774; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "In the range of 6 to 7 percent." Today you say GDP appears on track to grow about 5 percent in 2021; what changed in your assessment?"
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 11359; `msToCardWork`: 11359; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24, you said: "We expect that they will be transitory or temporary." Do you still stand by that?"
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
  `msToCard`: 6218; `msToCardWork`: 6218; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you said, 'So—and we think that those things are clearly temporary.' Now that you say it is time to retire 'transitory,' are you abandoning that earlier characterization of the reopening-related inflation drivers?"
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
  `msToCard`: 7252; `msToCardWork`: 7252; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you said, "It is also schools reopening in the fall, which should help as well." Given that schools have now reopened and you say the expected significant increase in labor supply has not happened, what do you now see as the causes of the participation shortfall and how should they be addressed?"
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to." (CHRG-117shrg44741, 2021-02-23, page 23)
  `msToCard`: 14111; `msToCardWork`: 14111; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I was answering the question about the precrisis trend, which is what we are trying to get back to." Today you say we are not going right back to the same economy—are you abandoning the goal of returning to the pre-crisis trend?"
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 9248; `msToCardWork`: 9248; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24 you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Given your statement today that the threat of persistently higher inflation has grown, what changed in your assessment?"
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 6543; `msToCardWork`: 6543; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." How do you reconcile that with your expectation today that inflation pressures will linger through the middle of next year?"
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 6806; `msToCardWork`: 6806; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." Do you still stand by that given your expectation that inflation pressures will linger well into next year?"
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 6141; `msToCardWork`: 6141; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Given your statement today about considering wrapping up the taper a few months sooner, what changed?"
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
  `msToCard`: 13427; `msToCardWork`: 13427; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you said, "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." Given your current statement that you did not predict the supply-side problems, do you still expect those price increases to partially reverse as bottlenecks unwind?"
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 11980; `msToCardWork`: 11980; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Now you say it is appropriate to discuss wrapping up purchases a few months earlier—will you explain this change?"
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 11926; `msToCardWork`: 11926; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "In your 2021-03-24 testimony you said, 'We expect that they will be transitory or temporary.' How do you reconcile that with your statement today that inflationary pressures are now sustained well into next year?"

### Cards that were Position changed in the previous fresh run and are not now

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Old prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg47083-s00420 to CHRG-117shrg47083-s00421 (a different earlier sentence), so the old prior quote is no longer the card prior; the sentence still has a Position changed card against the new prior New outcome: card (Position changed).
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Old prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg47083-s00421 to null the check did not run in this fresh run New outcome: no_card.
- Current: "But clearly the risk of more persist inflation has risen." (CHRG-117shrg52248, 2021-11-30, page 14)
  Old prior: "One way or the other, we are not going to be going into a period of high inflation for a long period of time because, of course, we have tools to address that." (CHRG-117shrg48918, 2021-07-15, page 27)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg48918-s00812 to null the check did not run in this fresh run New outcome: card (Consistent with the record).
- Current: "And I think what you have seen is you have seen our policy adapt, and you will see it continue to adapt." (CHRG-117shrg52248, 2021-11-30, page 14)
  Old prior: "Monetary policy is accommodative, and it needs to continue to be accommodative." (CHRG-117shrg44741, 2021-02-23, page 20)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg44741-s00535 to null the check did not run in this fresh run New outcome: card (Consistent with the record).
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248, 2021-11-30, page 20)
  Old prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg44741-s00474 to null the check did not run in this fresh run New outcome: no_card.
- Current: "So we are going to discuss the possibility of a faster conclusion and wrap up those purchases a little earlier." (CHRG-117shrg52248, 2021-11-30, page 33)
  Old prior: "We are going to keep—the balance sheet is going to continue to provide the support that we think the economy needs." (CHRG-117shrg44741, 2021-02-23, page 13)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg44741-s00321 to null the check did not run in this fresh run New outcome: no_card.

New Position changed cards in this fresh run that were not Position changed cards in the previous fresh run:

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)

## Screen vs every sentence to the judge (Nov 30, 2021)

Comparison of the screened fresh run (`data/replays/CHRG-117shrg52248-powell-fresh.json`) against the no-screen fresh run (`data/replays/CHRG-117shrg52248-powell-noscreen-fresh.json`), both for CHRG-117shrg52248 (powell, Nov 30, 2021). The no-screen run completed all 215 sentences with no HTTP 402.

| Metric | Screened run | No-screen run |
|---|---|---|
| Run date | 2026-12-17 (generated 2026-12-17T13:24:51.000Z) | 2026-12-17 (generated 2026-12-17T22:11:55.573Z) |
| Calls | 484 (0 cached) | 356 (0 cached) |
| Prompt tokens | 543993 | 648794 |
| Completion tokens | 693706 | 732340 |
| Total tokens | 1237699 | 1381134 |
| Sum of `usage.cost` | 1.1518751100000002 | 1.3844828200000003 |
| Sentences sent to the judge | 126 (125 returned a judge result; s00544 judge call failed to parse) | 215 |
| p50 ms to card | 10057 | 6882 |
| p95 ms to card | 22806 | 17247 |
| Cards that appeared before the answer ended out of cards timed | 45 of 71 | 68 of 93 |
| Cards by label | Consistent with the record: 58; Position changed: 13 | Consistent with the record: 83; Position changed: 10 |
| Models served with counts | deepseek-v4p1-flash-1214-ultrafast (481), glm-5p3 (3) | deepseek-v4p1-flash-1214-ultrafast (325), glm-5p3 (31) |

Ratio of no-screen to screened: calls 0.736 (356/484), total tokens 1.116 (1381134/1237699), `usage.cost` 1.202 (1.3844828200000003/1.1518751100000002).

The no-screen run used the full canonical topic list (23 topics) for retrieval because there is no screen to supply topics.

### Position changed cards in only one of the two runs

The card for "I think it is probably a good time to retire that word and try to explain more clearly what we mean." against "So—and we think that those things are clearly temporary." does not appear in the no-screen run (`msToCard` null); in the screened run it is present with `msToCard` 6277. In the no-screen run that sentence was sent to the judge, which returned no primary changed id.

Only in the screened run (6 cards):

- Current: "As I mentioned earlier, since the last meeting, we have seen basically elevated inflation pressures, we have seen very strong labor market data without any improvement in labor supply, and we have seen strong spending data too." (CHRG-117shrg52248-s00547)
  Prior: "We saw that what a really strong labor market does is it pulls those people in and also pulls people in who are on the sidelines or keeps people from leaving."
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248-s00267)
  Prior: "So—and we think that those things are clearly temporary."
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248-s00371)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent."
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248-s00189)
  Prior: "We expect that they will be transitory or temporary."
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248-s01025)
  Prior: "We expect that they will be transitory or temporary."
- Current: "You asked about the taper, so yes." (CHRG-117shrg52248-s00546)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year."

Only in the no-screen run (3 cards):

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248-s00189)
  Prior: "Inflation is elevated and will likely remain so in coming months before moderating."
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248-s00544)
  Prior: "But I think this is not a problem for this time, as near as I can figure, and if it does turn out to be, then we do have the tools we need."
- Current: "It is not really a supply chain issue, mostly, but some of it is." (CHRG-117shrg52248-s01171)
  Prior: "It is certainly one of the major factors."

CHRG-117shrg52248-s00189 appears in both runs but against different prior quotes, so its two cards are each listed as appearing in only one run.
