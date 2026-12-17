# Eval report

Generated: 2026-12-17T13:19:03.319Z
Model requested on every call: `auto`
Cached calls in this run: 4005 of 4083

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 129 of 215 sentences (60.0%)
- After (this run): 129 of 215 sentences (60.0%)
- All sessions in this eval: 1130 of 1805 sentences (62.6%)

## Screen failures after retries

- CHRG-117shrg52248 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg55794 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg55411 (yellen): 0 screen call(s) failed after retries
- CHRG-117shrg48918 (powell): 1 screen call(s) failed after retries: CHRG-117shrg48918-s00533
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
| C | CHRG-117shrg55794 | powell | CHRG-117shrg55794-s00166 | no | Position changed | CHRG-117shrg52248 2021-11-30 p.14 (CHRG-117shrg52248-s00372) [not an accepted prior] |
| D | CHRG-117shrg55411 | yellen | CHRG-117shrg55411-s00977 | yes | Position changed | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347) |

Catch rate: 2 of 4 (50.0%)

- A prior used: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
- B prior used: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
- C prior used: "I think my baseline expectation is still, as I mentioned, and of most forecasters, is still that inflation will move back down over the course of next year, closer to our target." (CHRG-117shrg52248, 2021-11-30, page 14)
- D prior used: "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." (CHRG-117shrg51633, 2021-06-16, page 16)

## Relation checks made in this run

The check wording was revised twice (task 004d and task 004e) after seeing results on these same cases.

| Session | Current sentence | Earlier kind | Relation | Earlier phrase | Earlier matched | Current phrase | Current matched | Final label |
|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00177 | view | revised | "6 to 7 percent" | yes | "about 5 percent" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00189 | view | revised | "transitory or temporary" | yes | "linger well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00222 | report | new_conditions | "do not really see price pressures" | yes | "price increases have spread much more broadly" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00264 | view | revised | "transitory or temporary" | yes | "different meanings to different people" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00267 | view | revised | "clearly temporary" | yes | "retire that word" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00317 | view | revised | "should help as well" | yes | "it has not happened" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00322 | view | revised | "what we are trying to get back to" | yes | "not going right back to the same economy" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00371 | view | revised | "do not expect" | yes | "has grown" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00374 | view | revised | "continue to be accommodative" | yes | "continue to adapt" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00379 | view | revised | "not think that those effects should either be large or persistent" | yes | "through the middle of next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00407 | report | new_conditions | "has slowed" | yes | "most recent data" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00408 | view | revised | "continue to add accommodation, not subtract it" | yes | "wrapping up the taper of our asset purchases" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00544 | view | revised | "should partially reverse" | yes | "did not predict the supply side problems" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00545 | view | revised | "I really do not expect that we will be in a situation where inflation rises to troubling levels" | yes | "what we missed" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00547 | view | revised | "pulls those people in" | yes | "without any improvement in labor supply" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00548 | view | new_conditions | "continue to add accommodation" | yes | "economy that is very strong and inflationary pressures that are high" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00549 | view | revised | "middle of next year" | yes | "a few months earlier" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00741 | view | revised | "not permitted under current law" | yes | "that is how I read the law" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00951 | report | new_conditions | "broad inflation pressures showing up in a lot of categories" | yes | "inflationary pressures are high" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01025 | view | revised | "not expect" | yes | "sustained well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01171 | report | revised | "what we have seen is that the supply side restrictions" | yes | "not really a supply chain issue, mostly" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00139 | view | revised | "do not really see price pressures" | yes | "price pressures have spread" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00159 | view | revised | "highly accommodative" | yes | "tightened significantly" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00166 | view | revised | "inflation will move back down over the course of next year" | yes | "Inflation has obviously surprised to the upside over the past year" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00286 | view | revised | "move patiently over time" | yes | "expeditious progress" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00379 | view | revised | "accommodative" | yes | "restrictive" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00399 | view | revised | "historically important legislation provided critical support" | yes | "did not pass judgment on the Tax Cuts and Jobs Act or the CARES Act" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00525 | view | new_conditions | "there will be a little bit slower growth" | yes | "growth seems to be picking up" | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00562 | view | revised | "continue what we can do to support the economy" | yes | "Yes" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00688 | view | revised | "move carefully and patiently" | yes | "make this move now" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00690 | view | revised | "move carefully and patiently" | yes | "we did" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00954 | view | revised | "We do not expect that that upward pressure will produce substantially higher prices" | yes | "prices went up a lot" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00988 | view | unrelated | "monetary policy is supporting this" | yes | "three main channels I would point to" | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01015 | view | revised | "not tied to" | yes | "without strong demand" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01086 | view | same | "not going to be going into a period of high inflation for a long period of time" | yes | "greatest pain would be if we allow this high inflation to just continue" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01237 | view | new_conditions | "before moderating" | yes | "we do not have that" | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01239 | view | new_conditions | "transitory or temporary" | yes | "still way higher than it needs to be" | yes | no card |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00055 | view | revised | "fragile" | yes | "robust" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00495 | view | revised | "sustainable debt path" | yes | "not sustainable on the 75-year basis" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00632 | view | revised | "do not see a prospective change in rules pertaining to the taxation of future realizations of capital gains as being a retroactive feature" | yes | "they could be applied on a retroactive basis" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00954 | view | revised | "highest priority" | yes | "number one priority" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00976 | view | revised | "transitory influences at work" | yes | "what I was not anticipating" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00977 | view | revised | "transitory influences" | yes | "could have used a better term than ‘‘transitory.’’" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s01001 | view | revised | "fragile" | yes | "situation of strength" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00138 | view | revised | "participation expanding" | yes | "participation in the labor market has not moved up from the low rates" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00339 | view | revised | "should either be large or persistent" | yes | "well above 2 percent" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00340 | view | revised | "good problem" | yes | "not comfortable with that" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00460 | view | revised | "it does not need to happen now" | yes | "we should not wait until the urgent need arises" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s00811 | view | revised | "temporary effect" | yes | "whether, in fact, we need to act" | yes | Position changed |
| CHRG-117shrg48918:powell | CHRG-117shrg48918-s01029 | view | new_conditions | "that has been appropriate" | yes | "not a national emergency like it was at the time" | yes | Consistent with the record |
| CHRG-117shrg52157:yellen | CHRG-117shrg52157-s00715 | report | new_conditions | "I have not had a detailed discussion with the IRS Commissioner about the issue that you raise" | yes | "We have discussed this with the IRS commissioner" | yes | no card |
| CHRG-117shrg52157:yellen | CHRG-117shrg52157-s00717 | report | unrelated | "I have not had a detailed discussion" | yes | "I promise to do so quickly" | yes | no card |
| synthetic:syn-r01 | syn-r01-s1 | view | revised | "clearly temporary" | yes | "no longer think that those things are clearly temporary" | yes | Position changed |
| synthetic:syn-r02 | syn-r02-s1 | view | revised | "expect that they will be transitory or temporary" | yes | "no longer expect that they will be transitory or temporary" | yes | Position changed |
| synthetic:syn-r03 | syn-r03-s1 | view | revised | "believe that it will" | yes | "no longer believe that it will" | yes | Position changed |
| synthetic:syn-r04 | syn-r04-s1 | view | revised | "does not seem likely" | yes | "did result" | yes | Position changed |
| synthetic:syn-r05 | syn-r05-s1 | view | revised | "do not expect" | yes | "now expect" | yes | Position changed |
| synthetic:syn-r06 | syn-r06-s1 | view | revised | "clearly temporary" | yes | "retire the word temporary" | yes | Position changed |
| synthetic:syn-r07 | syn-r07-s1 | view | revised | "transitory or temporary" | yes | "was a mistake" | yes | Position changed |
| synthetic:syn-r08 | syn-r08-s1 | view | revised | "this bout is temporary" | yes | "this bout has not proved temporary" | yes | Position changed |
| synthetic:syn-c02 | syn-c02-s1 | view | revised | "retire that word" | yes | "transitory or temporary" | yes | Position changed |
| synthetic:syn-c08 | syn-c08-s1 | view | revised | "retire that word" | yes | "transitory or temporary" | yes | Position changed |

## Synthetic cases: card label vs expected

| Expected | Position changed | Consistent with the record | No card |
|---|---|---|---|
| changed | 8 | 0 | 0 |
| consistent | 2 | 6 | 0 |
| none | 0 | 0 | 8 |

Correct: 22 of 24 (synthetic cases evaluated in memory only; never exported to web/)

The synthetic cases are dated 2022-12-01, after the Nov 30, 2021 hearing, so for `syn-c02` and `syn-c08` the record already holds "I think it is probably a good time to retire that word" and the check matched against it. The synthetic cases, their expected labels and the scoring are unchanged.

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
| control-powell-48918 | CHRG-117shrg48918 | powell | 5 | 3.44 | 1.45 |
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

### control-yellen-52157 (CHRG-117shrg52157, yellen, 2021-09-28)

- No Position changed cards.

## Position changed cards on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

Count: 16

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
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
- Current: "And I think what you have seen is you have seen our policy adapt, and you will see it continue to adapt." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "Monetary policy is accommodative, and it needs to continue to be accommodative." (CHRG-117shrg44741, 2021-02-23, page 20)
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)
- Current: "As I mentioned earlier, since the last meeting, we have seen basically elevated inflation pressures, we have seen very strong labor market data without any improvement in labor supply, and we have seen strong spending data too." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We saw that what a really strong labor market does is it pulls those people in and also pulls people in who are on the sidelines or keeps people from leaving." (CHRG-117shrg48918, 2021-07-15, page 32)
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "I would say that is how I read the law." (CHRG-117shrg52248, 2021-11-30, page 26)
  Prior: "No, and, of course, we are not permitted under current law." (CHRG-117shrg47083, 2021-03-24, page 37)
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)

## Comparison: task 004, task 004b, task 004c, task 004d, this run

Task 004, task 004b, task 004c and task 004d values are taken from git history of the report at HEAD (`data/evals/report.md`, whose previous-run column records task 004; `data/evals/results.json` and the committed replay file supply the task 004 p50, p95, `usage.cost` and Nov 30 replay card count, and the task 004b Nov 30 replay card count comes from the committed replay file; the committed report and results supply the task 004c and task 004d values). Neither task 004 nor task 004b had the call cache, so their cached calls are 0.

The relation check wording was revised twice (task 004d and task 004e) after seeing results on these same cases.

p50 ms to card, p95 ms to card, the share of cards that appeared before the answer ended and escalation for this run come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-17. Latency is not estimated for cached calls.

| Metric | Task 004 | Task 004b | Task 004c | Task 004d | This run (004e) |
|---|---|---|---|---|---|
| Catch rate | 1 of 4 (25.0%) | 2 of 4 (50.0%) | 0 of 4 (0.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Synthetic correct | 23 of 24 | 19 of 24 | 21 of 24 | 22 of 24 | 22 of 24 |
| Position changed cards, control-powell-48918 | 3 | 7 | 1 | 5 | 5 |
| Position changed cards, control-yellen-52157 | 0 | 1 | 0 | 1 | 0 |
| Position changed cards, Nov 30, 2021 replay | 8 | 15 | 0 | 18 | 16 |
| Escalation rate, Nov 30, 2021 replay | 141 of 215 sentences (65.6%) | 128 of 215 sentences (59.5%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) |
| p50 ms to card | 2547 | 8807 | 9086 | null | 10387 |
| p95 ms to card | 7332 | 17082 | 21603 | null | 24615 |
| Tokens | 4365216 | 11244793 | 9142340 | 101706 | 106228 |
| Calls (total) | 3401 | 4285 | 4037 | 4045 | 4083 |
| Calls cached | 0 | 0 | 497 | 3951 | 4005 |
| Calls uncached | 3401 | 4285 | 3540 | 94 | 78 |
| Sum of usage.cost | 3.4291047750000008 | 10.199053379999992 | 8.882569244999997 | 0.099166935 | 0.10271478499999999 |

## Comparison with previous run

Previous run generated: 2026-12-17T13:12:34.839Z
This run generated: 2026-12-17T13:19:03.319Z

| Metric | Previous | This run |
|---|---|---|
| Catch rate | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Escalation, Nov 30, 2021 replay | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) |
| Escalation, all sessions | 1130 of 1805 sentences (62.6%) | 1130 of 1805 sentences (62.6%) |
| Position changed cards, control-powell-48918 | 5 | 5 |
| Position changed cards per simulated hour, control-powell-48918 | 1.45 | 1.45 |
| Position changed cards, control-yellen-52157 | 1 | 0 |
| Position changed cards per simulated hour, control-yellen-52157 | 0.35 | 0.00 |
| Prompt tokens | 46262 | 46941 |
| Completion tokens | 55444 | 59287 |
| Total tokens | 101706 | 106228 |
| Calls | 4045 | 4083 |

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
| none | 0 | 0 | 8 |

Synthetic correct: previous 22 of 24; this run 22 of 24

## Metrics

Latency and answer-timing below come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-17. Latency is not estimated for cached calls.
- p50 ms to card: 10387
- p95 ms to card: 24615
- Cards that appeared before the answer ended: 50 of 80 timed cards (62.5%)
- Tokens: prompt 46941, completion 59287, total 106228
- Calls: 4083 (cached 4005, uncached 78)
- Sum of usage.cost: 0.10271478499999999
- Models served: deepseek-v4p1-flash-1214-ultrafast (4057), glm-5p3 (25), deepseek-v4p1-flash-1214 (1)

## Per-session summary

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Screen failures | Tokens | Calls | Cached calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 129 | 60.0% | 80 | 0 | 0 | 514 | 514 | 0 |
| CHRG-117shrg55794 | powell | 508 | 330 | 65.0% | 145 | 0 | 38013 | 1171 | 1140 | 0.034242869999999995 |
| CHRG-117shrg55411 | yellen | 396 | 233 | 58.8% | 96 | 0 | 18492 | 851 | 837 | 0.017440964999999996 |
| CHRG-117shrg48918 | powell | 429 | 286 | 66.7% | 130 | 1 | 23683 | 955 | 941 | 0.024260089999999998 |
| CHRG-117shrg52157 | yellen | 257 | 152 | 59.1% | 56 | 0 | 13193 | 514 | 508 | 0.014738745 |

## Web replay (uncached run)

- Run date: 2026-12-17 (generated 2026-12-17T13:24:51.000Z)
- Source file: `data/replays/CHRG-117shrg52248-powell-fresh.json`
- Calls: 484 (cached 0, uncached 484)
- Escalation: 126 of 215 sentences (58.6%)
- p50 ms to card: 10057
- p95 ms to card: 22806
- Cards that appeared before the answer ended: 45 of 71 timed cards (63.4%)
- Sum of `usage.cost`: 1.1518751100000002
- Models served: deepseek-v4p1-flash-1214-ultrafast (481), glm-5p3 (3)
- Card for "I think it is probably a good time to retire that word" against "So—and we think that those things are clearly temporary.": present, `msToCard` 6277

### Position changed cards (13)

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
  `msToCard`: 22806
  Follow-up: "On 2021-02-23, you said, \"In the range of 6 to 7 percent.\" What changed in your assessment of 2021 GDP growth?"
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 8253
  Follow-up: "On 2021-03-24, you said: \"We expect that they will be transitory or temporary.\" Do you still stand by that?"
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 12458
  Follow-up: "You said on 2021-03-24: “We expect that they will be transitory or temporary.” What did you mean by “transitory” then, and does it have the same meaning now?"
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
  `msToCard`: 6277
  Follow-up: "On 2021-07-15 you said, \"So—and we think that those things are clearly temporary.\" Now you say it is time to retire the word \"transitory\"; what exactly do you mean now, and are you stepping away from that earlier characterization?"
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
  `msToCard`: 15565
  Follow-up: "On 2021-07-15 you said, \"It is also schools reopening in the fall, which should help as well.\" Given that schools have reopened and you now say the expected significant increase in labor supply has not happened, what explains why that help did not materialize?"
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 12495
  Follow-up: "On 2021-03-24 you said, \"We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent.\" Given your statement today that the threat of persistently higher inflation has grown, what changed in your assessment?"
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 21437
  Follow-up: "On 2021-02-23 you said, \"I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do.\" How do you reconcile that with your statement today that inflation pressures will linger through the middle of next year?"
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 13527
  Follow-up: "On 2021-02-23 you said, \"I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do.\" How do you reconcile that with your expectation today that inflation pressures will linger into the middle of next year?"
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 12179
  Follow-up: "On 2021-09-28 you said, \"We would continue to add accommodation, not subtract it, until well into the middle of next year.\" Given your statement today about considering wrapping up the taper a few months sooner, what changed in your assessment?"
- Current: "You asked about the taper, so yes." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 22120
  Follow-up: "On 2021-09-28 you said, \"We would continue to add accommodation, not subtract it, until well into the middle of next year.\" Are you now walking that back by considering a faster taper?"
- Current: "As I mentioned earlier, since the last meeting, we have seen basically elevated inflation pressures, we have seen very strong labor market data without any improvement in labor supply, and we have seen strong spending data too." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We saw that what a really strong labor market does is it pulls those people in and also pulls people in who are on the sidelines or keeps people from leaving." (CHRG-117shrg48918, 2021-07-15, page 32)
  `msToCard`: 25823
  Follow-up: "On 2021-07-15 you said, \"We saw that what a really strong labor market does is it pulls those people in and also pulls people in who are on the sidelines or keeps people from leaving.\" Today you say we have seen very strong labor market data without any improvement in labor supply—how do you reconcile those?"
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 19308
  Follow-up: "On 2021-09-28 you said, \"We would continue to add accommodation, not subtract it, until well into the middle of next year.\" Given today's discussion of wrapping up purchases a few months earlier, what changed?"
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 21697
  Follow-up: "On 2021-03-24 you said, 'We expect that they will be transitory or temporary.' How do you reconcile that with your statement today that inflationary pressures are now being sustained well into next year?"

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
