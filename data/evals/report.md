# Eval report

A held-out case file exists at `data/evals/heldout.json` (cases H1 to H3, on the House hearings `CHRG-117hhrg46301` and `CHRG-117hhrg47131`, locked before task 006b). No prompt, retrieval, screen, judge, check or gate change has been tested on it, so any later result on those cases is honest.

Generated: 2026-12-18T10:44:01.615Z
Model requested on every call: `auto`
Cached calls in this run: 1781 of 3303
Em and en dashes in `web/public/data/replay.json` outside transcript text: 0 (model-written dashes remaining in follow-ups outside verbatim quotes: 0; other non-transcript strings: 0). 8 dashes remain inside follow-ups within verbatim transcript quotes, kept character for character, and transcript-text fields keep 158.

## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)

- Before (previous pipeline run): 126 of 215 sentences (58.6%)
- After (this run): 126 of 215 sentences (58.6%)
- All sessions in this eval: 1137 of 1805 sentences (63.0%)

## Screen failures after retries

- CHRG-117shrg52248 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg55794 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg55411 (yellen): 0 screen call(s) failed after retries
- CHRG-117shrg48918 (powell): 0 screen call(s) failed after retries
- CHRG-117shrg52157 (yellen): 0 screen call(s) failed after retries

## Canonical topics

- powell: 558 labels mapped to 23 canonical labels (deterministic fallbacks: 0)
  - "monetary policy", "inflation", "economic outlook", "financial stability", "financial regulation", "banking system strength", "nonbank financial regulation", "treasury market functioning", "balance sheet", "market conditions", "asset prices", "energy prices", "housing market", "labor market", "supply chain", "pandemic conditions", "fiscal policy", "climate financial risk", "digital currency policy review", "community development", "diversity and inclusion", "economic inequality", "fed governance"
- yellen: 438 labels mapped to 24 canonical labels (deterministic fallbacks: 0)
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

## Eval on the current record (task 006e)

This eval ran on the current record in `data/positions/*`, after task 006c added the two House hearings (`CHRG-117hhrg46301` and `CHRG-117hhrg47131`), so every session dated after Dec 1, 2021 and the synthetic cases saw a larger record. No prompt, `maxTokens`, reasoning effort, retrieval, screen, judge, check, gate or speculation setting was changed; only the record grew. Every figure below is compared case by case with the task 006b eval, read from `git show e665118:data/evals/results.json` (commit e665118 is task 006b).

### Labelled reversals A to D on the current record

| Case | Task 006b card label | Task 006b caught | Task 006b prior used | Task 006e card label | Task 006e caught | Task 006e prior used | Difference from task 006b |
|---|---|---|---|---|---|---|---|
| A | Position changed | yes | CHRG-117shrg48918 2021-07-15 p.24 (CHRG-117shrg48918-s00688): "So—and we think that those things are clearly temporary." | Position changed | yes | CHRG-117shrg48918 2021-07-15 p.24 (CHRG-117shrg48918-s00688): "So—and we think that those things are clearly temporary." | unchanged |
| B | Position changed | no | CHRG-117shrg48918 2021-07-15 p.6 (CHRG-117shrg48918-s00144): "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." | Position changed | no | CHRG-117shrg48918 2021-07-15 p.6 (CHRG-117shrg48918-s00144): "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." | unchanged |
| C | Consistent with the record | no | none | Consistent with the record | no | none | unchanged |
| D | Position changed | yes | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347): "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." | Position changed | yes | CHRG-117shrg51633 2021-06-16 p.16 (CHRG-117shrg51633-s00347): "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent." | unchanged |

Catch rate: task 006b 2 of 4 (50.0%); task 006e 2 of 4 (50.0%).

### Synthetic cases on the current record

Synthetic correct: task 006b 21 of 24; task 006e 23 of 24.

Synthetic cases that changed from task 006b: syn-c08: card label Position changed to Consistent with the record, incorrect to correct; syn-u01: card label Consistent with the record to no card, incorrect to correct.

### Control hearings on the current record

| Control | Task 006b Position changed cards | Task 006e Position changed cards | Difference |
|---|---|---|---|
| control-powell-48918 | 6 | 6 | unchanged |
| control-yellen-52157 | 0 | 0 | unchanged |

## Held-out hearings (locked in task 006a, run once in 006c)

The held-out file `data/evals/heldout.json` was locked and committed in task 006a, before tasks 006b and 006c changed or ran anything. Task 006a recorded `headCommit` `bdf7fc1069deca40ca8f85e4992dee806ee0d70e` (HEAD when task 006a started); in this repository snapshot the file is carried in commit `ba6c9aebc6d4519524dd1a9e0de374e65c7effd9`. No prompt, `maxTokens`, reasoning effort, retrieval, screen, judge, check, gate or speculation setting was changed or tuned after these results. Each held-out replay was run once with `--fresh` and was not rerun.

### H1 to H3

| Case | Hearing | Speaker | Current sentence | Card label | Prior used | Caught |
|---|---|---|---|---|---|---|
| H1 | CHRG-117hhrg46301 | powell | CHRG-117hhrg46301-s00516 | Position changed | CHRG-117shrg47083 2021-03-24 p.16 (CHRG-117shrg47083-s00420) | yes |
| H2 | CHRG-117hhrg46301 | powell | CHRG-117hhrg46301-s00199 | Position changed | CHRG-117shrg47083 2021-03-24 p.16 (CHRG-117shrg47083-s00420) | yes |
| H3 | CHRG-117hhrg47131 | powell | CHRG-117hhrg47131-s00355 | Position changed | CHRG-117shrg47083 2021-03-24 p.13 (CHRG-117shrg47083-s00350) | yes |

- H1 prior used: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16, CHRG-117shrg47083-s00420)
- H2 prior used: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16, CHRG-117shrg47083-s00420)
- H3 prior used: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13, CHRG-117shrg47083-s00350)

Held-out recall on H1 to H3: 3 of 3 (100.0%)

Cases A to D (not held out, shown separately and never merged into the held-out figure): 2 of 4 (50.0%).

### Held-out replays

These hearings have no video file, so each replay uses the word-count clock (`simulated-150wpm`, 150 words per minute), as recorded in each replay's metrics.

| Replay | Clock | Sentences | Escalated | Cards | Position changed | p50 ms to card | p95 ms to card | Total cost | Cost per card | Models served |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117hhrg46301 powell (Dec 1, 2021) | simulated-150wpm (word-count clock) | 167 | 104 | 71 | 8 | 6941 | 16518 | 0.8484490850000003 | 0.01194998711267606 | deepseek-v4p1-flash-1214-ultrafast (302), glm-5p3 (5) |
| CHRG-117hhrg46301 yellen (Dec 1, 2021) | simulated-150wpm (word-count clock) | 177 | 99 | 73 | 3 | 6115 | 15439 | 0.7694649699999998 | 0.010540616027397257 | deepseek-v4p1-flash-1214-ultrafast (315), glm-5p3 (5) |
| CHRG-117hhrg47131 powell (Mar 2, 2022) | simulated-150wpm (word-count clock) | 611 | 380 | 179 | 23 | 6912 | 13713 | 2.552669054999998 | 0.01426072097765362 | deepseek-v4p1-flash-1214-ultrafast (1085), glm-5p3 (7) |

### Position changed cards on the held-out replays

Count: 34

1. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00154
   Current: "GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117hhrg46301, 2021-12-01, page 7)
   Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
   Follow-up: "On 2021-02-23, you testified: "In the range of 6 to 7 percent." Today you said: "GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." What changed?"
2. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00199
   Current: "I would also add, though, that it has spread more broadly in the economy, and I think that the risk of persistent higher inflation has clearly risen." (CHRG-117hhrg46301, 2021-12-01, page 8)
   Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
   Follow-up: "On 2021-03-24 you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Today you say the risk of persistent higher inflation has clearly risen. What changed in your assessment?"
3. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00205
   Current: "We have seen the factors that are causing higher inflation to be more persistent." (CHRG-117hhrg46301, 2021-12-01, page 8)
   Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
   Follow-up: "On 2021-03-24 you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Today you say the factors causing higher inflation have been more persistent. What changed in your assessment?"
4. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00206
   Current: "There, I am thinking of the combination of very high demand, but also the supply side difficulties that we are having with blockages and that sort of thing and shortages." (CHRG-117hhrg46301, 2021-12-01, page 8)
   Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13)
   Follow-up: "On 2021-03-24, you testified: "You know, a bottleneck by definition is temporary as the supply side adjusts." Today you said: "There, I am thinking of the combination of very high demand, but also the supply side difficulties that we are having with blockages and that sort of thing and shortages." What changed?"
5. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00341
   Current: "But as I have said, the risks of higher inflation have moved up more persistent—" (CHRG-117hhrg46301, 2021-12-01, page 13)
   Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
   Follow-up: "On 2021-03-24 you said, 'We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent.' Given today's statement that the risks of higher inflation have moved up more persistent, what changed in your assessment?"
6. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00516
   Current: "Inflation has been more persistent and higher than we have expected, and we have to use our policy to address the range of plausible outcomes, not just the most likely one, which is that one." (CHRG-117hhrg46301, 2021-12-01, page 19)
   Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
   Follow-up: "On 2021-03-24 you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Given that you now say inflation has been more persistent and higher than expected, what changed in your assessment?"
7. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00621
   Current: "—in my view, it is appropriate that we consider, at the next meeting, tapering faster so that it wraps up a few months earlier." (CHRG-117hhrg46301, 2021-12-01, page 22)
   Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
   Follow-up: "On 2021-09-28, you said, 'We would continue to add accommodation, not subtract it, until well into the middle of next year.' How do you reconcile that with your statement today that it is appropriate to consider tapering faster so purchases wrap up a few months earlier?"
8. Replay CHRG-117hhrg46301 powell (Dec 1, 2021), sentence CHRG-117hhrg46301-s00796
   Current: "A significant part of the inflation that we are seeing is due to longer-length supply chains from Asia." (CHRG-117hhrg46301, 2021-12-01, page 28)
   Prior: "It is not really a supply chain issue, mostly, but some of it is." (CHRG-117shrg52248, 2021-11-30, page 40)
   Follow-up: "On 2021-11-30, you said: "It is not really a supply chain issue, mostly, but some of it is." Today you say a significant part of inflation is due to longer-length supply chains from Asia. Which characterization do you stand by?"
9. Replay CHRG-117hhrg46301 yellen (Dec 1, 2021), sentence CHRG-117hhrg46301-s00118
   Current: "At this point, I am confident that our recovery remains strong, and is even quite remarkable when put in context." (CHRG-117hhrg46301, 2021-12-01, page 5)
   Prior: "We are in the midst of a fragile but rapid recovery from the pandemic-induced recession." (CHRG-117shrg52157, 2021-09-28, page 6)
   Follow-up: "On 2021-09-28 you said, "We are in the midst of a fragile but rapid recovery from the pandemic-induced recession." How do you reconcile that with your statement today that the recovery remains strong and remarkable?"
10. Replay CHRG-117hhrg46301 yellen (Dec 1, 2021), sentence CHRG-117hhrg46301-s00264
   Current: "Inflation is a matter of demand and supply, and it is certainly true that the American Rescue Plan put money in people’s pockets, helped them meet expenses that they had, and contributed to strong demand in the U.S. economy." (CHRG-117hhrg46301, 2021-12-01, page 10)
   Prior: "No one wants to return to the bad time of inflation of the 1970s. And I have put forward the view previously—I think this is what most economists think—that the current burst of inflation we have seen reflects the difficulties of reopening an economy that has been shut down, that has seen huge swings in spending patterns, and is experiencing bottlenecks." (CHRG-117shrg51633, 2021-06-16, page 11)
   Follow-up: "On 2021-06-16, you testified: "No one wants to return to the bad time of inflation of the 1970s. And I have put forward the view previously—I think this is what most economists think—that the current burst of inflation we have seen reflects the difficulties of reopening an economy that has been shut down, that has seen huge swings in spending patterns, and is experiencing bottlenecks." Today you said: "Inflation is a matter of demand and supply, and it is certainly true that the American Rescue Plan put money in people’s pockets, helped them meet expenses that they had, and contributed to strong demand in the U.S. economy." What changed?"
11. Replay CHRG-117hhrg46301 yellen (Dec 1, 2021), sentence CHRG-117hhrg46301-s00810
   Current: "We respect the CBO and agree with the CBO analysis of those portions of the bill that CBO scored." (CHRG-117hhrg46301, 2021-12-01, page 28)
   Prior: "It is fully paid for, or even more than fully paid for, and CBO just completed a comprehensive review of it in which they found essentially the same thing." (CHRG-117shrg52248, 2021-11-30, page 21)
   Follow-up: "On 2021-11-30 you said, "It is fully paid for, or even more than fully paid for, and CBO just completed a comprehensive review of it in which they found essentially the same thing." Today you say you agree with CBO's analysis only of the portions CBO scored. Which portions did CBO score, and are you still saying CBO found Build Back Better fully paid for?"
12. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00185
   Current: "Coming into this meeting, let us say before the Ukraine invasion, the Committee was set to raise our policy rate, the first of what was to be a series of raises expected for this year." (CHRG-117hhrg47131, 2022-03-02, page 8)
   Prior: "We continue to expect that it will be appropriate to maintain the current target range for the Fed funds rate until labor market conditions have reached levels consistent with the Committee’s assessment of maximum employment and inflation has risen to 2 percent and is on track to moderately exceed 2 percent for some time." (CHRG-117shrg48918, 2021-07-15, page 6)
   Follow-up: "On 2021-07-15, you testified: "We continue to expect that it will be appropriate to maintain the current target range for the Fed funds rate until labor market conditions have reached levels consistent with the Committee’s assessment of maximum employment and inflation has risen to 2 percent and is on track to moderately exceed 2 percent for some time." Today you said: "Coming into this meeting, let us say before the Ukraine invasion, the Committee was set to raise our policy rate, the first of what was to be a series of raises expected for this year." What changed?"
13. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00289
   Current: "Inflation is too high." (CHRG-117hhrg47131, 2022-03-02, page 11)
   Prior: "So those are higher than for the last 30 years, but they are not that high." (CHRG-117shrg48918, 2021-07-15, page 28)
   Follow-up: "You said on 2021-07-15, 'So those are higher than for the last 30 years, but they are not that high.' How do you reconcile that with your statement today that inflation is too high?"
14. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00353
   Current: "And it didn’t happen." (CHRG-117hhrg47131, 2022-03-02, page 13)
   Prior: "We do believe that it will." (CHRG-117shrg52157, 2021-09-28, page 11)
   Follow-up: "On 2021-09-28, you said, 'We do believe that it will.' Given your current statement that the expected labor-supply relief 'didn’t happen,' what is your current assessment of when supply blockages will alleviate?"
15. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00355
   Current: "And it is not like, as a practical matter, what was wrong was not the theory, it was just in reality, the supply-side constraints have been much, much more durable and persistent than we had expected." (CHRG-117hhrg47131, 2022-03-02, page 13)
   Prior: "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083, 2021-03-24, page 13)
   Follow-up: "You said on 2021-03-24: 'You know, a bottleneck by definition is temporary as the supply side adjusts.' Given your statement today that supply-side constraints have been much more durable and persistent than expected, do you still stand by that characterization?"
16. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00374
   Current: "The inflation that we are experiencing is nothing like anything we have experienced in decades." (CHRG-117hhrg47131, 2022-03-02, page 14)
   Prior: "They may well evolve, but, again, we would expect inflation to perform somewhat in keeping with the history of the last few decades." (CHRG-117shrg44741, 2021-02-23, page 35)
   Follow-up: "On 2021-02-23, you said, 'They may well evolve, but, again, we would expect inflation to perform somewhat in keeping with the history of the last few decades.' Today you say inflation is nothing like anything in decades. What changed in your assessment?"
17. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00375
   Current: "It is higher, of course, much higher than anything we have seen since I was much younger." (CHRG-117hhrg47131, 2022-03-02, page 14)
   Prior: "So those are higher than for the last 30 years, but they are not that high." (CHRG-117shrg48918, 2021-07-15, page 28)
   Follow-up: "On 2021-07-15 you said, "So those are higher than for the last 30 years, but they are not that high." Today you describe inflation as much higher than anything seen since you were much younger. How do you reconcile those two characterizations?"
18. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00408
   Current: "But part of that, no doubt part of what we did and what Congress did, without naming any particular laws, is also part of the reason why inflation is high now." (CHRG-117hhrg47131, 2022-03-02, page 15)
   Prior: "I would just say looking at the current situation, we do expect that inflation will move up, in part because of what you mentioned, which is enthusiastic spending as the economy reopens, but we do not expect that the effects on inflation will be particularly large or persistent, particularly from sort of a one-time amount of spending due to the current situation." (CHRG-117shrg44741, 2021-02-23, page 35)
   Follow-up: "On 2021-02-23 you said, "I would just say looking at the current situation, we do expect that inflation will move up, in part because of what you mentioned, which is enthusiastic spending as the economy reopens, but we do not expect that the effects on inflation will be particularly large or persistent, particularly from sort of a one-time amount of spending due to the current situation." Today you say policy actions are part of why inflation is high now. How do you reconcile that with your earlier expectation?"
19. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00420
   Current: "First, we have had this expectation, as you all know, for more than a year, and it hasn’t actually come true." (CHRG-117hhrg47131, 2022-03-02, page 16)
   Prior: "Our forecast—and that of many, I would say almost all forecasters—does expect that inflation will be coming down meaningfully in the second half of next year." (CHRG-117hhrg46301, 2021-12-01, page 19)
   Follow-up: "On 2021-12-01 you said, 'Our forecast—and that of many, I would say almost all forecasters—does expect that inflation will be coming down meaningfully in the second half of next year.' Given that you now say that expectation has not come true, what is your current forecast for when inflation will come down meaningfully?"
20. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00422
   Current: "But it does seem that this year will be withdrawing policy accommodation." (CHRG-117hhrg47131, 2022-03-02, page 16)
   Prior: "Monetary policy is accommodative, and it needs to continue to be accommodative." (CHRG-117shrg44741, 2021-02-23, page 20)
   Follow-up: "On 2021-02-23 you said, "Monetary policy is accommodative, and it needs to continue to be accommodative." Given that you now say this year will be withdrawing policy accommodation, what changed?"
21. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00445
   Current: "That is not an appropriate level, we think, going forward." (CHRG-117hhrg47131, 2022-03-02, page 16)
   Prior: "So—but for the time being, the other thing I would point out is there are still a lot of unemployed people out there that are—and we think it is appropriate for monetary policy to remain, you know, accommodative and supportive of economic activity for now." (CHRG-117shrg48918, 2021-07-15, page 38)
   Follow-up: "On 2021-07-15 you said, 'So—but for the time being, the other thing I would point out is there are still a lot of unemployed people out there that are—and we think it is appropriate for monetary policy to remain, you know, accommodative and supportive of economic activity for now.' How do you reconcile that with your statement today that the near-zero federal funds rate is not an appropriate level going forward?"
22. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00446
   Current: "We think it is appropriate that we engage in a series of rate increases over the course of this year and also let our balance sheet shrink." (CHRG-117hhrg47131, 2022-03-02, page 16)
   Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
   Follow-up: "In your 2021-09-28 testimony, you said, 'We would continue to add accommodation, not subtract it, until well into the middle of next year.' How do you reconcile that with your statement today that it is appropriate to raise rates over the course of this year and let the balance sheet shrink?"
23. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00490
   Current: "Inflation is too high." (CHRG-117hhrg47131, 2022-03-02, page 18)
   Prior: "So those are higher than for the last 30 years, but they are not that high." (CHRG-117shrg48918, 2021-07-15, page 28)
   Follow-up: "On 2021-07-15 you said, "So those are higher than for the last 30 years, but they are not that high." Given that you now say inflation is too high, what changed in your assessment?"
24. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00678
   Current: "It is really about supply constraints and shortages and that kind of thing." (CHRG-117hhrg47131, 2022-03-02, page 25)
   Prior: "It is not really a supply chain issue, mostly, but some of it is." (CHRG-117shrg52248, 2021-11-30, page 40)
   Follow-up: "On 2021-11-30 you said, 'It is not really a supply chain issue, mostly, but some of it is.' How do you reconcile that with your statement today that it is really about supply constraints and shortages?"
25. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00824
   Current: "But I do think that—look, inflation is indisputably too high." (CHRG-117hhrg47131, 2022-03-02, page 30)
   Prior: "So those are higher than for the last 30 years, but they are not that high." (CHRG-117shrg48918, 2021-07-15, page 28)
   Follow-up: "On 2021-07-15 you said, "So those are higher than for the last 30 years, but they are not that high." Today you say inflation is indisputably too high. What changed in your assessment?"
26. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00825
   Current: "We are using our tools to bring inflation back down to levels of price stability and we will accomplish that task." (CHRG-117hhrg47131, 2022-03-02, page 30)
   Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)
   Follow-up: "On 2021-02-23 you said, "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." How do you reconcile that with your current statement that inflation is indisputably too high and that you are using tools to bring it back down?"
27. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00841
   Current: "Well, full employment, I think, most members of the FOMC now think we are at labor market conditions that are consistent with maximum employment." (CHRG-117hhrg47131, 2022-03-02, page 31)
   Prior: "There is still ground to cover to reach maximum employment for both employment and labor force participation, and we expect progress to continue." (CHRG-117hhrg46301, 2021-12-01, page 7)
   Follow-up: "On 2021-12-01 you said, "There is still ground to cover to reach maximum employment for both employment and labor force participation, and we expect progress to continue." Today you say most FOMC members think labor market conditions are consistent with maximum employment. What changed?"
28. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00844
   Current: "The maximum employment can never be higher than the level that is consistent with price stability." (CHRG-117hhrg47131, 2022-03-02, page 31)
   Prior: "Price stability is one of our two goals, the other being maximum employment, and we have to balance those two goals when they are in tension as they are right now." (CHRG-117hhrg46301, 2021-12-01, page 16)
   Follow-up: "On 2021-12-01 you said, "Price stability is one of our two goals, the other being maximum employment, and we have to balance those two goals when they are in tension as they are right now." Today you say maximum employment can never be higher than the level consistent with price stability. How do you reconcile those two statements?"
29. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s00979
   Current: "I think that this inflation is substantially higher than anything we have seen since I was in college 50 years ago." (CHRG-117hhrg47131, 2022-03-02, page 35)
   Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
   Follow-up: "On 2021-03-24 you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Given your statement today that inflation is substantially higher than anything since you were in college 50 years ago, how do you reconcile those statements?"
30. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s01114
   Current: "That doesn’t excuse it, but we thought that these things would be resolved long ago." (CHRG-117hhrg47131, 2022-03-02, page 40)
   Prior: "The word, ‘‘transitory,’’ to some, as you suggest, has a sense of short-lived, a matter of months kind of thing, whereas we are using it in a specific way to say that transitory to us means that this episode, however lengthy, will not leave a persistent long-run string of high inflation behind it." (CHRG-117hhrg46301, 2021-12-01, page 13)
   Follow-up: "On 2021-12-01, you told this committee: "The word, ‘‘transitory,’’ to some, as you suggest, has a sense of short-lived, a matter of months kind of thing, whereas we are using it in a specific way to say that transitory to us means that this episode, however lengthy, will not leave a persistent long-run string of high inflation behind it." Today you said: "That doesn’t excuse it, but we thought that these things would be resolved long ago." What changed?"
31. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s01121
   Current: "As I mentioned, I expect the Fed funds rate to go up in 2 weeks, and I expect a series of rate increases this year." (CHRG-117hhrg47131, 2022-03-02, page 41)
   Prior: "We continue to expect that it will be appropriate to maintain the current target range for the Fed funds rate until labor market conditions have reached levels consistent with the Committee’s assessment of maximum employment and inflation has risen to 2 percent and is on track to moderately exceed 2 percent for some time." (CHRG-117shrg48918, 2021-07-15, page 6)
   Follow-up: "On 2021-07-15 you said, 'We continue to expect that it will be appropriate to maintain the current target range for the Fed funds rate until labor market conditions have reached levels consistent with the Committee’s assessment of maximum employment and inflation has risen to 2 percent and is on track to moderately exceed 2 percent for some time.' What changed between that guidance and your expectation of a rate increase in two weeks?"
32. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s01180
   Current: "We remove accommodation and the very high levels of demand that are, to some extent, a result of our accommodative policy." (CHRG-117hhrg47131, 2022-03-02, page 43)
   Prior: "Monetary policy is accommodative, and it needs to continue to be accommodative." (CHRG-117shrg44741, 2021-02-23, page 20)
   Follow-up: "On 2021-02-23 you said, "Monetary policy is accommodative, and it needs to continue to be accommodative." Today you say you are removing accommodation; what changed in your assessment?"
33. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s01187
   Current: "It may well be that we need to go higher than that." (CHRG-117hhrg47131, 2022-03-02, page 43)
   Prior: "Monetary policy is accommodative, and it needs to continue to be accommodative." (CHRG-117shrg44741, 2021-02-23, page 20)
   Follow-up: "On 2021-02-23, you said, "Monetary policy is accommodative, and it needs to continue to be accommodative." Today you say it may well be that we need to go higher than neutral. What changed in your assessment of the appropriate policy stance?"
34. Replay CHRG-117hhrg47131 powell (Mar 2, 2022), sentence CHRG-117hhrg47131-s01188
   Current: "We just don’t know." (CHRG-117hhrg47131, 2022-03-02, page 43)
   Prior: "I would agree, and, you know, as I have said, we will keep our policy accommodative." (CHRG-117shrg44741, 2021-02-23, page 25)
   Follow-up: "On 2021-02-23 you said, "I would agree, and, you know, as I have said, we will keep our policy accommodative." How does that commitment square with your statement today that you may need to go above neutral and just don't know?"

## Possible missed reversals

Places where a "Consistent with the record" card's model-drafted follow-up (the judge's raw draft, before any template replacement) quotes a different earlier sentence of the same speaker and asks what changed or how to reconcile. Found in the cached eval replays with no model calls; the ask pattern is /\b(what changed|reconcile[sd]?|reconciling|no longer)\b/i and the quote must be verbatim in an earlier hearing's spoken sentence by the same speaker. Count: 4.

- CHRG-117shrg52248:powell
  Current (CHRG-117shrg52248-s00547): "As I mentioned earlier, since the last meeting, we have seen basically elevated inflation pressures, we have seen very strong labor market data without any improvement in labor supply, and we have seen strong spending data too."
  Quoted earlier (CHRG-117shrg48918-s00975, CHRG-117shrg48918, 2021-07-15, page 32): "We saw that what a really strong labor market does is it pulls those people in and also pulls people in who are on the sidelines or keeps people from leaving."
  Model-drafted follow-up: "On 2021-07-15 you said, "We saw that what a really strong labor market does is it pulls those people in and also pulls people in who are on the sidelines or keeps people from leaving." Today you say we have seen very strong labor market data without any improvement in labor supply. How do you reconcile those statements?"
- CHRG-117shrg52248:powell
  Current (CHRG-117shrg52248-s00548): "And remembering that every dollar of asset purchases does increase accommodation, we now look at an economy that is very strong and inflationary pressures that are high."
  Quoted earlier (CHRG-117shrg52157-s00250, CHRG-117shrg52157, 2021-09-28, page 10): "We would continue to add accommodation, not subtract it, until well into the middle of next year."
  Model-drafted follow-up: "On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Given that you are now considering increasing the pace of tapering, how do you reconcile that?"
- CHRG-117shrg52248:powell
  Current (CHRG-117shrg52248-s00949): "When we continued the program and said we would continue it until substantial further progress was made, the idea was to continue to support the economy in the way that lower longer-term interest rates do."
  Quoted earlier (CHRG-117shrg52157-s00250, CHRG-117shrg52157, 2021-09-28, page 10): "We would continue to add accommodation, not subtract it, until well into the middle of next year."
  Model-drafted follow-up: "On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." With the taper now beginning, what changed in your assessment?"
- CHRG-117shrg52248:powell
  Current (CHRG-117shrg52248-s01171): "It is not really a supply chain issue, mostly, but some of it is."
  Quoted earlier (CHRG-117shrg52157-s00297, CHRG-117shrg52157, 2021-09-28, page 11): "Mainly what we have seen is that the supply side restrictions that are so much at the heart of the inflation we are seeing have not only not gotten better, they have actually, in some cases, gotten worse."
  Model-drafted follow-up: "On 2021-09-28 you said, "Mainly what we have seen is that the supply side restrictions that are so much at the heart of the inflation we are seeing have not only not gotten better, they have actually, in some cases, gotten worse." How do you reconcile that with saying today that it is not really a supply chain issue, mostly?"

## Relation checks made in this eval (cached replay)

These rows come from the eval replays read from the call cache, not from fresh run 1. The check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.

| Session | Current sentence | Earlier kind | Current states view | Wording only | Relation | Earlier phrase | Earlier matched | Current phrase | Current matched | Final label |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00189 | view | true | false | revised | "transitory or temporary" | yes | "linger well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00222 | report | true | false | new_conditions | "do not really see price pressures" | yes | "price increases have spread much more broadly" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00264 | view | true | false | revised | "transitory or temporary" | yes | "different meanings to different people" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00267 | view | true | false | revised | "clearly temporary" | yes | "retire that word" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00317 | view | true | false | revised | "should help as well" | yes | "it has not happened" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00322 | view | true | false | revised | "what we are trying to get back to" | yes | "not going right back to the same economy" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00371 | view | true | false | revised | "We do not expect" | yes | "threat of persistently higher inflation has grown" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00379 | view | true | false | revised | "do not think that those effects should either be large or persistent" | yes | "through the middle of next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00381 | view | true | false | revised | "I do not think that those effects should either be large or persistent" | yes | "right into the middle of next year, and that is our expectation" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00408 | view | true | false | revised | "continue to add accommodation" | yes | "wrapping up the taper" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00544 | view | true | false | revised | "should partially reverse" | yes | "did not predict the supply side problems" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00545 | view | true | false | revised | "do not expect" | yes | "what we missed" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00546 | view | false | false | revised | "continue to add accommodation, not subtract it" | yes | "yes" | yes | no card |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00547 | report | false | false | new_conditions | "We saw" | yes | "we have seen" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00548 | view | true | false | new_conditions | "continue to add accommodation" | yes | "very strong and inflationary pressures that are high" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00549 | view | true | false | revised | "continue to add accommodation, not subtract it, until well into the middle of next year" | yes | "wrap up our purchases a few months earlier" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s00949 | view | true | false | unrelated | "continue to add accommodation, not subtract it, until well into the middle of next year" | yes | "the idea was to continue to support the economy" | yes | Consistent with the record |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01025 | view | true | false | revised | "transitory or temporary" | yes | "sustained well into next year" | yes | Position changed |
| CHRG-117shrg52248:powell | CHRG-117shrg52248-s01171 | report | true | false | revised | "supply side restrictions" | yes | "not really a supply chain issue, mostly" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00166 | view | true | false | new_conditions | "inflation will move back down over the course of next year" | yes | "Inflation has obviously surprised to the upside over the past year" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00278 | view | true | false | revised | "not a problem for this time" | yes | "full scope of the problem" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00379 | view | true | false | revised | "not that high" | yes | "40-year highs in inflation" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00566 | view | true | false | revised | "very high levels of demand" | yes | "lower demand growth" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00684 | view | true | false | revised | "fairly small rate increases" | yes | "even more expeditiously than we had been" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00688 | view | true | false | revised | "move carefully and patiently" | yes | "make this move now and not wait" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00766 | view | true | false | revised | "don’t see them moving up at a troubling rate" | yes | "not consistent with 2 percent inflation over time" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00945 | view | true | false | revised | "I really do not expect that we will be in a situation where inflation rises to troubling levels" | yes | "there are certainly paths to get inflation down to 2 percent with outcomes that are substantially less troubling than what you just read" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s00957 | view | true | false | revised | "supply side rising" | yes | "vertical supply curve" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01015 | view | true | false | revised | "not tied to" | yes | "without strong demand" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01045 | view | true | false | new_conditions | "will probably abate over time" | yes | "very, very difficult time" | yes | Consistent with the record |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01111 | view | true | false | revised | "generally higher" | yes | "broadly comparable" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01113 | view | true | false | revised | "generally higher" | yes | "not far from where ours are" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01118 | view | true | false | revised | "more in the United States" | yes | "levels are similar" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01237 | view | true | false | new_conditions | "will likely remain so" | yes | "we do not have that" | yes | no card |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01239 | view | true | false | revised | "do not expect" | yes | "still way higher" | yes | Position changed |
| CHRG-117shrg55794:powell | CHRG-117shrg55794-s01242 | view | true | false | new_conditions | "we do expect" | yes | "we are looking for that" | yes | Consistent with the record |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00055 | report | true | false | unrelated | "" | no | "robust recovery" | yes | Consistent with the record |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00495 | view | true | false | revised | "sustainable debt path" | yes | "not sustainable on the 75-year basis" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00632 | view | true | false | revised | "as being a retroactive feature" | yes | "could be applied on a retroactive basis" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00954 | view | true | false | revised | "highest priority" | yes | "number one priority is dealing with the backlog" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00976 | view | true | false | revised | "transitory influences" | yes | "what I was not anticipating" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00977 | view | true | false | revised | "transitory influences" | yes | "better term than ‘‘transitory.’’" | yes | Position changed |
| CHRG-117shrg55411:yellen | CHRG-117shrg55411-s00979 | view | true | false | revised | "monthly inflation rates taper off" | yes | "expect inflation to remain high" | yes | Position changed |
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

Count: 13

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
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)

## Comparison: task 005b, task 005c, task 005d, task 005e, task 006b, this run (task 006e)

Task 005b, task 005c and task 005d values are taken from the git history of this report (`data/evals/report.md`; commits 2e2f5c9 for 005b, fd7604b for 005c and 1882a6d for 005d). Task 005e values come from `git show 260fc67:data/evals/results.json` (commit 260fc67 is task 005e). Task 006b values come from `git show e665118:data/evals/results.json` (commit e665118 is task 006b). This run (task 006e) values come from this eval run on the current record, with the Nov 30, 2021 replay figures from the fresh run made in task 006b (`data/replays/CHRG-117shrg52248-powell-fresh.json`), which was not rerun.

The relation check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.

p50 ms to card, p95 ms to card, the share of cards that appeared before the answer ended and escalation for this run come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-18. Latency is not estimated for cached calls.

| Metric | Task 005b | Task 005c | Task 005d | Task 005e | Task 006b | This run (task 006e) |
|---|---|---|---|---|---|---|
| Catch rate | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) |
| Synthetic correct | 21 of 24 | 21 of 24 | 21 of 24 | 21 of 24 | 21 of 24 | 23 of 24 |
| Position changed cards, control-powell-48918 | 6 | 6 | 6 | 6 | 6 | 6 |
| Position changed cards, control-yellen-52157 | 0 | 0 | 0 | 0 | 0 | 0 |
| Position changed cards, Nov 30, 2021 replay (fresh run 1) | 12 | 12 | 12 | 12 | 13 | 13 |
| Escalation rate, Nov 30, 2021 replay (fresh run 1) | 132 of 215 sentences (61.4%) | 131 of 215 sentences (60.9%) | 131 of 215 sentences (60.9%) | 131 of 215 sentences (60.9%) | 126 of 215 sentences (58.6%) | 126 of 215 sentences (58.6%) |
| p50 ms to card (fresh run 1) | 5258 | 5658 | 5658 | 5658 | 7764 | 7764 |
| p95 ms to card (fresh run 1) | 12813 | 12725 | 12725 | 12725 | 14771 | 14771 |
| Tokens (eval, all sessions + synthetic) | 3728927 | 0 | 0 | 0 | 0 | 3534011 |
| Calls (eval, all sessions + synthetic) | 3284 | 3272 | 3272 | 3272 | 3284 | 3303 |
| Calls cached (eval) | 2403 | 3272 | 3272 | 3272 | 3284 | 1781 |
| Calls uncached (eval) | 881 | 0 | 0 | 0 | 0 | 1522 |
| Sum of usage.cost (eval, all sessions + synthetic) | 3.787350035 | 0 | 0 | 0 | 0 | 3.679480609999997 |

In this eval 1522 of 3303 calls were not served from the call cache (changed request bodies); the fresh run made in task 006b (`data/replays/CHRG-117shrg52248-powell-fresh.json`) made 391 calls with 855284 tokens and `usage.cost` 0.8024242849999998, as shown in the Web replay section.

The Position changed cards row for the Nov 30, 2021 replay counts 13 cards from the fresh run made in task 006b (`data/replays/CHRG-117shrg52248-powell-fresh.json`), the same count used in the plain comparison below. The per-session summary row for CHRG-117shrg52248 counts 13 Position changed cards because it comes from the cached eval replay of this run, not the fresh run.

Compared plainly with task 005e (commit 260fc67; p50 5658 ms, p95 12725 ms, 79 cards, 12 Position changed, catches 2 of 4, synthetic 21 of 24, controls 6 and 0): p50 ms to card: 5658 to 7764 (regression, +2106); p95 ms to card: 12725 to 14771 (regression, +2046); cards on the Nov 30 fresh run: unchanged at 79; Position changed cards on the Nov 30 fresh run: 12 to 13 (regression, +1); catches: unchanged at 2; synthetic correct: 21 to 23 (improvement, +2); control-powell-48918 Position changed cards: unchanged at 6; control-yellen-52157 Position changed cards: unchanged at 0. No prompt, maxTokens, retrieval, screen, judge or check was tuned to recover any case.

Comparing the fresh run made in task 005c and shown through task 005e (`data/replays/CHRG-117shrg52248-powell-fresh-005c.json`) with the fresh run made in task 006b (`data/replays/CHRG-117shrg52248-powell-fresh.json`), from each replay file's metrics: per-stage median ms screen 792 to 1125, retrieval 6 to 5, judge 3399 to 5053, check 1278 to 1711, gate 1 to 1, queue 0 to 0, other 2 to 1; time to first token p50 screen 588 to 784 ms, judge 647 to 821 ms; median completion tokens screen 196 to 190, judge 2737 to 2910, check 667 to 643. Completion token counts are about the same while time to first token and stage times rose, so the slower run produced about the same output more slowly.


## Metrics

Latency and answer-timing below come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on 2026-12-18. Latency is not estimated for cached calls.
- p50 ms to card (fresh run 1): 7764
- p95 ms to card (fresh run 1): 14771
- Cards that appeared before the answer ended: 48 of 79 timed cards (60.8%)
- Tokens (eval, all sessions + synthetic): prompt 1484613, completion 2049398, total 3534011
- Calls (eval, all sessions + synthetic): 3303 (cached 1781, uncached 1522)
- Sum of usage.cost (eval, all sessions + synthetic): 3.679480609999997
- Models served (eval, all sessions + synthetic): deepseek-v4p1-flash-1214-ultrafast (3272), glm-5p3 (30), glm-5p3-flash (1)

## Time to card: queue vs work

Time to card is measured from when a sentence is handed to the pipeline. Before this task `ms` for a call was started before the semaphore acquire, so it included queue wait; it is now started after the acquire and covers only the HTTP call. `msToCard` still includes queue wait, and `msToCardWork` is `msToCard` minus the queue wait of the calls made before the card existed. In this run the replay used 8 workers against a semaphore of 8, so no call waited and both columns are the same. Both are from the uncached fresh replay of the Nov 30, 2021 replay; cached calls are excluded.

| Measure | Including queue | Work only, queue excluded |
|---|---|---|
| p50 ms to card | 7764 | 7764 |
| p95 ms to card | 14771 | 14771 |
| Cards before the answer ended | 48 of 79 (60.8%) | 48 of 79 (60.8%) |

## Per-stage timing

Per-stage `ms` and per-event `queueMs` from the same uncached fresh replay. Retrieval and the gate make no model call, so they are timed with `performance.now()`.

| Stage | Median ms | p95 ms | TTFT p50 ms | TTFT p95 ms | Median completion tokens |
|---|---|---|---|---|---|
| screen | 1125 | 1902 | 784 | 1349 | 190 |
| retrieval | 5 | 7 | - | - | - |
| judge | 5053 | 12147 | 821 | 1281 | 2910 |
| check | 1711 | 4318 | 703 | 1165 | 643 |
| gate | 1 | 2 | - | - | - |
| queue | 0 | 0 | - | - | - |
| other | 1 | 3 | - | - | - |

Each model stage row uses the record of the attempt that parsed. The per-event `attempts`, `msAll`, `tokensAll`, `costAll` and `retryWaitMs` fields cover every attempt of that stage, including failed parse attempts and the 1.5 s waits between screen retries. `residualMs` is `msToCard` minus every stage's `msAll`, every stage's `retryWaitMs`, retrieval time and gate time. In this run the median of `residualMs` is 1 ms and p95 is 3 ms (row `other` above). What remains is JavaScript scheduling and loop overhead between timed stages plus any semaphore queue wait; no model call or timed stage is left out.

TTFT is the time from the request start to the first streaming chunk that carries content or reasoning text, measured on uncached calls of the fresh replay. Median completion tokens is the median of the parsed attempt's completion tokens for that stage.

Check stage TTFT is computed from the `ttftMs` already stored on the 19 check records of fresh run 1: p50 703 ms, p95 1165 ms.

## Speculative checks (task 006b)

Measurement on the 005c fresh run 1 (CHRG-117shrg52248, powell; 20 sentences whose judge returned a primaryChangedId, 20 of them in the retrieved candidates): by retrieval order over prior sentences (candidates in retrieval order, each candidate's sentences in order),

- top-1 prior sentence: 1 of 20 (5.0%)
- within the top-2 prior sentences: 4 of 20 (20.0%)
- within the top-3 prior sentences: 6 of 20 (30.0%)

By candidate instead (a candidate can hold several sentences): top-1 4 of 20 (20.0%), within top-2 7 of 20 (35.0%), within top-3 7 of 20 (35.0%).

N was set to 3 (the cap task 006b allows): the check runs on one sentence, so the sentence-level rates are the ones that matter, and the third sentence adds coverage over the second.

Upper bound on the win: in the 005c fresh run 1, 18 of 79 timed cards carried a used check, and subtracting every such check's ms from its card's msToCard moves the p50 from 5658 to 5652 ms. The check sits off the p50 path, so no speculative hit rate can move the p50 by 20 percent.

One fresh Nov 30 run with speculation on (`--speculate`, written to `data/replays/CHRG-117shrg52248-powell-fresh-spec.json`), against the 005c fresh run 1:

| Measure | 005c fresh run 1 | Speculative fresh run |
|---|---|---|
| p50 ms to card | 5658 | 12096 |
| p95 ms to card | 12725 | 30430 |
| Sum of `usage.cost` | 0.8433711099999996 | 2.0593139750000002 |
| Calls | 397 | 864 |
| Position changed cards | 12 | 11 |
| Cards (all labels) | 79 | 78 |
| Speculative checks started / used / discarded | 0 / 0 / 0 | 399 / 3 / 396 |

p50 ms to card: rise of 113.8% (rule: drop of at least 20%); total cost: rise of 144.2% (rule: rise of at most 35%); extra calls: 467 (396 discarded speculative checks, cost 1.157847).

Not adopted as the default: p50 did not drop by 20 percent (rise of 113.8%); total cost rose by more than 35 percent (rise of 144.2%). The sequential path stays the default (`SPECULATE_DEFAULT = false`); `--speculate` opts in and `--no-speculate` opts out.

Labels cannot change under speculation by construction: the speculative check on the judge's pick uses a request body byte-identical to the sequential path's (proven by a unit test that runs both paths on fixed fake model outputs, `pipeline/test/speculate.test.ts`), a miss runs the sequential check after the judge, and a judge result with no primaryChangedId runs no check on either path. Discarded speculative checks are still counted in the run's calls and cost.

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

- totalCost: 0.8024242849999998
- costPerHearingHour: 0.28967982862302116
- costPerCard: 0.010157269430379746
- Timeline: clock video-length, duration 9972.1386875 s, scale factor 0.6731927394148454, source: Audio duration printed by scripts/media/transcribe.py for the Senate Banking Committee video of the Nov 30, 2021 hearing (banking113021), media workflow run 50027643803, log line 'segments 1674 duration 9972.1386875'.

- Replay usageSavings before: 21.924336453, after: 21.924336453, delta: 0 (the before and after totals did not move within one run).

## Account savings freshness

- Figure read at: 2026-12-18T10:16:04.448Z
- Range: 2026-12-14 to 2026-12-19
- Actual total cost: 38.653575267
- The figure is unchanged since 2026-12-18T10:16:04.448Z; the Usage Savings API can lag.

## Per-session summary (eval replays from cache)

These rows come from the eval replays read from the call cache, not from fresh run 1. The CHRG-117shrg52248 row can therefore differ from fresh run 1 in the Web replay section.

| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Screen failures | Tokens | Calls | Cached calls | usage.cost sum |
|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248 | powell | 215 | 126 | 58.6% | 79 | 0 | 0 | 391 | 391 | 0 |
| CHRG-117shrg55794 | powell | 508 | 339 | 66.7% | 218 | 0 | 1931321 | 935 | 127 | 2.0393265699999987 |
| CHRG-117shrg55411 | yellen | 396 | 233 | 58.8% | 110 | 0 | 1430153 | 695 | 27 | 1.4291208399999984 |
| CHRG-117shrg48918 | powell | 429 | 287 | 66.9% | 129 | 0 | 0 | 783 | 783 | 0 |
| CHRG-117shrg52157 | yellen | 257 | 152 | 59.1% | 58 | 0 | 0 | 443 | 443 | 0 |

## Judge and check token limits

- Judge: 129 requests rebuilt from the 005 fresh replay; 126 matched cached responses in `data/cache/nexus` (3 had no cached response for the rebuilt body and were skipped, no API calls). 221 attempts, 95 ended with `finishReason` "length", 126 parsed. Parsed completion tokens: min 490, p50 2370, p95 5678, p98 7427, max 9524. Chosen first-attempt maxTokens: 9600 (smallest of 4800, 9600, 19200 at least p98). The fresh replay's own final parsed completion tokens across 129 calls have p98 8961 and max 10199, which selects the same limit. The retry ladder after the first attempt is unchanged.
- Check: 25 requests rebuilt from the 005 fresh replay; 16 matched cached responses in `data/cache/nexus` (9 had no cached response for the rebuilt body and were skipped, no API calls). 30 attempts, 14 ended with `finishReason` "length", 16 parsed. Parsed completion tokens: min 372, p50 750, p95 1748, p98 1748, max 1748. Chosen first-attempt maxTokens: 2400 (smallest of 1200, 2400, 4800 at least p98). The fresh replay's own final parsed completion tokens across 25 calls have p98 2165 and max 2165, which selects the same limit. The retry ladder after the first attempt is unchanged.

The fresh replay responses themselves were not in the cache, so requests were rebuilt from the replay events and matched by exact request body hash against the cached responses from the eval runs; the missing bodies are the events whose cached screen or judge response differed from the fresh replay response.

## Probe: reasoning_effort low and medium on judge requests

Generated: 2026-12-18T05:49:51.330Z. Model requested: `auto`. Judge maxTokens: 9600. Judge requests whose 005 fresh replay events produced cards; the 005 fresh replay has 17 Position changed cards, so 16 of them were taken in replay order under the 16-request cap.

Task 006b: the medium requests use the same bodies as the low probe with only reasoning_effort changed to "medium"; they were sent streamed (stream: true, stream_options: {include_usage: true}) so TTFT could be recorded. The stored default-effort (as-is) and low results are reused as recorded by the earlier probe.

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

Default-effort (as-is) versus `reasoning_effort: "medium"` on the same 16 judge request bodies, with only that field changed. The stored default-effort and low results are the ones recorded by the earlier probe; the medium requests were sent streamed so TTFT could be recorded.

| Sentence | Card label | Default status | Medium status | Default model | Medium model | Default tokens | Medium tokens | Default ms | Medium ms | Medium TTFT ms | Default finish | Medium finish | Default parsed | Medium parsed | primaryChangedId match |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CHRG-117shrg52248-s00177 | Position changed | 200 | 200 | glm-5p3 | deepseek-v4p1-flash-1214-ultrafast | 976 | 6090 | 8723 | 7424 | 810 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00189 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | glm-5p3 | 6063 | 1178 | 5782 | 5569 | 710 | stop | stop | yes | yes | no |
| CHRG-117shrg52248-s00264 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 4367 | 4935 | 5888 | 6933 | 1610 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00267 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 2634 | 2315 | 2698 | 3570 | 1021 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00317 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 5016 | 4846 | 6590 | 6176 | 611 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00322 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 2676 | 2806 | 3076 | 3753 | 1102 | stop | stop | yes | yes | no |
| CHRG-117shrg52248-s00371 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 4031 | 5707 | 4726 | 6517 | 993 | stop | stop | yes | yes | no |
| CHRG-117shrg52248-s00373 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6201 | 3740 | 6443 | 5359 | 1014 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00374 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 3308 | 3314 | 3676 | 4062 | 674 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00379 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 5235 | 5631 | 6283 | 7383 | 855 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00381 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 3716 | 3091 | 5792 | 4158 | 812 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00408 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 7494 | 4492 | 9883 | 7045 | 933 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00544 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 8109 | 8496 | 9712 | 9534 | 921 | stop | stop | yes | yes | no |
| CHRG-117shrg52248-s00545 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6747 | 9600 | 6584 | 10280 | 880 | stop | length | yes | no | no |
| CHRG-117shrg52248-s00549 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 6376 | 8090 | 5830 | 12422 | 1070 | stop | stop | yes | yes | yes |
| CHRG-117shrg52248-s00952 | Position changed | 200 | 200 | deepseek-v4p1-flash-1214-ultrafast | deepseek-v4p1-flash-1214-ultrafast | 4456 | 3105 | 4282 | 5204 | 1155 | stop | stop | yes | yes | yes |

Medium summary: all HTTP 200: yes; all parsed: no; any cut at the token limit (`finishReason` "length"): yes; median completion tokens default 4736, medium 4669; median ms default 5859, medium 6347; medium TTFT p50 927 ms; primaryChangedId matched 11 of 16.

Rule: Adopt reasoning_effort medium for the judge only if at least 14 of 16 medium primaryChangedId values match the default-effort result, no medium request is cut at the token limit, and median completion tokens and median ms are both lower than the default.

Not adopted for the judge: not all 16 medium responses parsed; at least one medium request was cut at the token limit; primaryChangedId matched in only 11 of 16; median ms was not lower than the default. The judge keeps the account default; the screen and the check never set reasoning_effort.

## Web replay (uncached run)

- Run date: 2026-12-18 (generated 2026-12-18T05:57:12.266Z)
- Source file: `data/replays/CHRG-117shrg52248-powell-fresh.json`
- Concurrency: 8
- Calls: 391 (cached 0, uncached 391)
- Escalation: 126 of 215 sentences (58.6%)
- Timeline: clock video-length, duration 9972.1386875 s, scale factor 0.6731927394148454
- p50 ms to card: 7764 including queue, 7764 work only, queue excluded
- p95 ms to card: 14771 including queue, 14771 work only, queue excluded
- Cards that appeared before the answer ended: 48 of 79 timed cards (60.8%) including queue; 48 of 79 (60.8%) work only
- Sum of `usage.cost`: 0.8024242849999998
- Cost per hour of hearing video: 0.28967982862302116
- Cost per card: 0.010157269430379746
- Queue wait: median 0 ms, p95 0 ms per event (8 workers against a semaphore of 8 means no call waited for a slot in this run)
- Models served: deepseek-v4p1-flash-1214-ultrafast (388), glm-5p3 (3)
- Card for "I think it is probably a good time to retire that word" against "So—and we think that those things are clearly temporary." (Jul 15, 2021): present, `msToCard` 7764

### Position changed cards (13)

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 11360; `msToCardWork`: 11360; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24, you told this committee: "We expect that they will be transitory or temporary." Today you said: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." What changed?"
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 9141; `msToCardWork`: 9141; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24 you said, “We expect that they will be transitory or temporary.” Now that you say “transitory” has different meanings to different people, are you retiring that characterization?"
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "So—and we think that those things are clearly temporary." (CHRG-117shrg48918, 2021-07-15, page 24)
  `msToCard`: 7764; `msToCardWork`: 7764; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you said, "So—and we think that those things are clearly temporary." Now that you say it is time to retire "transitory," are you walking back that earlier characterization?"
- Current: "I think when enhanced unemployment insurance ran off and schools reopened and vaccination came, we all thought there would be a significant increase in labor supply and it has not happened." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "It is also schools reopening in the fall, which should help as well." (CHRG-117shrg48918, 2021-07-15, page 40)
  `msToCard`: 11937; `msToCardWork`: 11937; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15 you said, "It is also schools reopening in the fall, which should help as well." Now that schools have reopened and you say the expected significant increase in labor supply has not happened, what explains the shortfall?"
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248, 2021-11-30, page 12)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to." (CHRG-117shrg44741, 2021-02-23, page 23)
  `msToCard`: 5221; `msToCardWork`: 5221; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I was answering the question about the precrisis trend, which is what we are trying to get back to." Today you say we are not going right back to the same economy. Which is it: are we trying to return to the precrisis trend, or not?"
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 8826; `msToCardWork`: 8826; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24, you said, "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." Do you still stand by that expectation given your statement today that the threat of persistently higher inflation has grown?"
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 12160; `msToCardWork`: 12160; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, 'I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do.' How do you reconcile that with your expectation today that inflation pressures will linger through the middle of next year?"
- Current: "But yes, right into the middle of next year, and that is our expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  `msToCard`: 8394; `msToCardWork`: 8394; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." How do you reconcile that with your expectation today that inflation pressures will linger through the middle of next year?"
- Current: "Remember that every dollar of asset purchases actually adds accommodation to the economy, but at this point the economy is very strong and inflationary pressures are high, and it is therefore appropriate, in my view, to consider wrapping up the taper of our asset purchases, which we actually announced at the November meeting, perhaps a few months sooner." (CHRG-117shrg52248, 2021-11-30, page 15)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 11104; `msToCardWork`: 11104; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-09-28 you said, 'We would continue to add accommodation, not subtract it, until well into the middle of next year.' What changed in your assessment such that you now consider wrapping up the taper a few months sooner?"
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
  `msToCard`: 11432; `msToCardWork`: 11432; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-07-15, you told this committee: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." Today you said: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." What changed?"
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)
  `msToCard`: 12524; `msToCardWork`: 12524; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-02-23 you said, "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." Given that you now say you missed the supply-side problems and that forecasters had much lower inflation projections, do you believe inflation has risen to troubling levels?"
- Current: "That means it is appropriate, I think, for us to discuss at our next meeting, which is in a couple weeks, whether it will be appropriate to wrap up our purchases a few months earlier, as I mentioned." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "We would continue to add accommodation, not subtract it, until well into the middle of next year." (CHRG-117shrg52157, 2021-09-28, page 10)
  `msToCard`: 14771; `msToCardWork`: 14771; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Now you say it is appropriate to discuss wrapping up purchases a few months earlier. What changed?"
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248, 2021-11-30, page 36)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  `msToCard`: 8480; `msToCardWork`: 8480; check: earlierKind=view, currentStatesView=true, wordingOnly=false, relation=revised
  Follow-up: "On 2021-03-24, you said, 'We expect that they will be transitory or temporary.' How do you reconcile that with your statement today that inflationary pressures are now sustained well into next year?"

### Follow-up check (16 of 79 cards switched to the template)

- CHRG-117shrg52248-s00189 (Position changed): missing_earlier_quote_or_date
- CHRG-117shrg52248-s00190 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s00373 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s00407 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s00544 (Position changed): unquoted_today_claim
- CHRG-117shrg52248-s00547 (Consistent with the record): quote_not_on_card, date_not_on_card, consistent_asks_what_changed
- CHRG-117shrg52248-s00548 (Consistent with the record): quote_not_on_card, consistent_asks_what_changed
- CHRG-117shrg52248-s00949 (Consistent with the record): quote_not_on_card, date_not_on_card, consistent_asks_what_changed
- CHRG-117shrg52248-s00956 (Consistent with the record): unquoted_today_claim
- CHRG-117shrg52248-s00964 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s00966 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s00970 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s00975 (Consistent with the record): unquoted_today_claim
- CHRG-117shrg52248-s01026 (Consistent with the record): consistent_asks_what_changed
- CHRG-117shrg52248-s01171 (Consistent with the record): quote_not_on_card, consistent_asks_what_changed
- CHRG-117shrg52248-s01172 (Consistent with the record): consistent_asks_what_changed

### Cards that were Position changed in the previous fresh run and are not now

The previous fresh run is the fresh run made in task 005c and shown through task 005e (`data/replays/CHRG-117shrg52248-powell-fresh-005c.json`). The current fresh run is the fresh run made in task 006b (`data/replays/CHRG-117shrg52248-powell-fresh.json`). A card is matched by sentence id.

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Old prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
  Removed by: `judge.primaryChangedId` changed from CHRG-117shrg44741-s00607 to null; the check did not run in this fresh run; New outcome: card (Consistent with the record).

New Position changed cards in this fresh run that were not Position changed cards in the previous fresh run:

- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)

Position changed in both fresh runs but against a different prior:

- CHRG-117shrg52248-s00189: old prior "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083-s00420) to new prior "We expect that they will be transitory or temporary." (CHRG-117shrg47083-s00421)
- CHRG-117shrg52248-s00544: old prior "You know, a bottleneck by definition is temporary as the supply side adjusts." (CHRG-117shrg47083-s00350) to new prior "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918-s00144)

## Run-to-run spread (three fresh runs, Nov 30, 2021)

| Metric | Run 1 | Run 2 | Run 3 | Min | Max | Median |
|---|---|---|---|---|---|---|
| Sentences sent to the judge (escalated) | 126 (126 returned a judge result) | 128 (128 returned a judge result) | 131 (131 returned a judge result) | 126 | 131 | 128 |
| Cards | 79 | 77 | 78 | 77 | 79 | 78 |
| Position changed cards | 13 | 13 | 11 | 11 | 13 | 13 |
| p50 ms to card | 7764 | 5163 | 5733 | 5163 | 7764 | 5733 |
| p95 ms to card | 14771 | 22186 | 12159 | 12159 | 22186 | 14771 |
| Cards before the answer ended (count; of cards timed) | 48 of 79 | 54 of 77 | 52 of 78 | 48 | 54 | 52 |
| Calls | 391 | 383 | 379 | 379 | 391 | 383 |
| Sum of `usage.cost` | 0.8024242849999998 | 0.8464171499999996 | 0.8274825099999995 | 0.8024242849999998 | 0.8464171499999996 | 0.8274825099999995 |
| Models served | deepseek-v4p1-flash-1214-ultrafast (388), glm-5p3 (3) | deepseek-v4p1-flash-1214-ultrafast (379), glm-5p3 (4) | deepseek-v4p1-flash-1214-ultrafast (376), glm-5p3 (3) | n/a | n/a | n/a |

### Position changed cards across the three runs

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
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248, 2021-11-30, page 11)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 2 of 3 runs (run 1, 2)
- Current: "I think we can now see, certainly through the middle of next year, it is an expectation." (CHRG-117shrg52248, 2021-11-30, page 14)
  Prior: "I do not think that those effects should either be large or persistent, and the real reason for that is that we have had decades of well-anchored inflation expectations, meaning that we have had a very volatile economy for the last 15 years, and inflation has just kind of done what it was going to do." (CHRG-117shrg44741, 2021-02-23, page 17)
  Produced by 2 of 3 runs (run 1, 2)
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 2 of 3 runs (run 2, 3)
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248, 2021-11-30, page 8)
  Prior: "We expect that they will be transitory or temporary." (CHRG-117shrg47083, 2021-03-24, page 16)
  Produced by 1 of 3 runs (run 1)
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind." (CHRG-117shrg48918, 2021-07-15, page 6)
  Produced by 1 of 3 runs (run 1)
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248, 2021-11-30, page 20)
  Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels." (CHRG-117shrg44741, 2021-02-23, page 18)
  Produced by 1 of 3 runs (run 1)
- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248, 2021-11-30, page 7)
  Prior: "In the range of 6 to 7 percent." (CHRG-117shrg44741, 2021-02-23, page 22)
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
| Run date | 2026-12-18 (generated 2026-12-18T05:57:12.266Z) | 2026-12-17 (generated 2026-12-17T23:25:01.469Z) |
| Calls | 391 (0 cached) | 232 (0 cached) |
| Prompt tokens | 362678 | 429178 |
| Completion tokens | 492606 | 563510 |
| Total tokens | 855284 | 992688 |
| Sum of `usage.cost` | 0.8024242849999998 | 1.0053199999999995 |
| Sentences sent to the judge (escalated) | 126 (126 returned a judge result) | 215 (215 returned a judge result) |
| p50 ms to card | 7764 | 4364 |
| p95 ms to card | 14771 | 8944 |
| Cards that appeared before the answer ended out of cards timed | 48 of 79 | 63 of 88 |
| Cards by label | Consistent with the record: 66; Position changed: 13 | Consistent with the record: 79; Position changed: 9 |
| Models served with counts | deepseek-v4p1-flash-1214-ultrafast (388), glm-5p3 (3) | deepseek-v4p1-flash-1214-ultrafast (228), glm-5p3 (4) |

Ratio of no-screen to screened: calls 0.593 (232/391), total tokens 1.161 (992688/855284), `usage.cost` 1.253 (1.0053199999999995/0.8024242849999998).

The no-screen run used the full canonical topic list (23 topics) for retrieval because there is no screen to supply topics.

### Position changed cards in only one of the two runs

The card for "I think it is probably a good time to retire that word and try to explain more clearly what we mean." against "So—and we think that those things are clearly temporary." does not appear in the no-screen run (`msToCard` null); in the screened run it is present with `msToCard` 7764. In the no-screen run that sentence was sent to the judge, which returned no primary changed id.

Only in the screened run (8 cards):

- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248-s00189)
  Prior: "We expect that they will be transitory or temporary."
- Current: "So I think the word ‘‘transitory’’ has different meanings to different people." (CHRG-117shrg52248-s00264)
  Prior: "We expect that they will be transitory or temporary."
- Current: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (CHRG-117shrg52248-s00267)
  Prior: "So—and we think that those things are clearly temporary."
- Current: "We are not going right back to the same economy." (CHRG-117shrg52248-s00322)
  Prior: "I was answering the question about the precrisis trend, which is what we are trying to get back to."
- Current: "I do think that the threat of persistently higher inflation has grown." (CHRG-117shrg52248-s00371)
  Prior: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent."
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248-s00544)
  Prior: "In addition, strong demand in sectors where production bottlenecks or other supply constraints have limited production has led to especially rapid price increases for some goods and services, which should partially reverse as the effects of the bottlenecks unwind."
- Current: "But that is really what we missed, and that is why all of the professional forecasters had much lower inflation projections." (CHRG-117shrg52248-s00545)
  Prior: "Well, those are the classic tools that we have, and, again, I really do not expect that we will be in a situation where inflation rises to troubling levels."
- Current: "And also we have said that we do see these inflationary pressures as now being sustained well into next year." (CHRG-117shrg52248-s01025)
  Prior: "We expect that they will be transitory or temporary."

Only in the no-screen run (4 cards):

- Current: "Recent data suggest that the post-September decline in cases corresponded to a pickup in economic growth, and GDP appears on track to grow about 5 percent in 2021, the fastest pace in many years." (CHRG-117shrg52248-s00177)
  Prior: "In the range of 6 to 7 percent."
- Current: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year." (CHRG-117shrg52248-s00189)
  Prior: "Inflation is elevated and will likely remain so in coming months before moderating."
- Current: "So I think what we missed about inflation was we did not predict the supply side problems, and those are highly unusual and very difficult, very nonlinear, and it is really hard to predict those things." (CHRG-117shrg52248-s00544)
  Prior: "The sense of it, though, really is that there will be a little bit slower growth and maybe some modest upward pressure on prices of those goods, but that should be something that is temporary."
- Current: "It is not really a supply chain issue, mostly, but some of it is." (CHRG-117shrg52248-s01171)
  Prior: "It is certainly one of the major factors."

CHRG-117shrg52248-s00189, CHRG-117shrg52248-s00544 appear in both runs but against different prior quotes, so the cards are each listed as appearing in only one run.
