# Haply demo video: script for Eddy to read

Read it in your own voice (the rules ban AI voiceovers; any language is allowed).
Every number below comes from data/evals/report.md (the uncached web replay run of Dec 17) or the run reports in .agent/runs. The only {braces} left are yours to fill.
Lines in [brackets] are what is on screen, not spoken.

## 0:00 Cold open (about 8 s)
[Senate Banking video, Nov 30, 2021. Powell: "I think it is probably a good time to retire that word." The Haply card slides in beside him with his Jul 15, 2021 words, "clearly temporary", page 24.]
[No voice from you here; Powell's own audio plays.]

## 0:10 The problem (about 25 s)
This is Jerome Powell under oath in November 2021, dropping the word "transitory".
That July, to the same committee, he called inflation "clearly temporary".
If you're the staffer or reporter asking the next question, that earlier line is buried in hundreds of pages of past hearing transcripts.
By the time you find it, the hearing has moved on.

## 0:35 What I built (about 25 s)
Haply is for the person asking the questions.
While an official testifies, it shows their own earlier sworn words, word for word from the government transcript, with the hearing, date and page.
It never says true or false. A card says "Consistent with the record", "Position changed" or "No prior statement", and it drafts the follow-up question.
If either quote doesn't match the transcript exactly, there's no card.

## 1:00 How I used Nexus (about 30 s)
I built it with Claude Code as my coding agent, running on GitHub Actions and pointed at Fireworks Nexus with the model set to Nexus Auto.
I wrote each task and reviewed each run. Auto picked the model per turn: a DeepSeek flash model for almost every turn, and a GLM model for a few.
Haply calls Nexus Auto at runtime too. It screens every sentence of testimony and only escalates the ones that look like a position.
On the Nov 30 hearing, about 61 percent of sentences went up to the judge, and the whole hearing cost about 30 cents per hour of video.

## 1:30 Demo (about 45 s)
[Replay screen: the Nov 30 hearing plays sentence by sentence.]
Here's the real Nov 30 hearing, replayed from the transcript.
[Card lands on "retire that word".]
Powell says it's time to retire that word, and the card lands about seven seconds later: July 15, page 24, "clearly temporary", with a follow-up question ready.
[Record screen: Powell's timeline on inflation.]
This is his record on inflation across six hearings, with the point where his position changed.
[Evals panel.]
On four real reversals I labelled by hand, it caught two. I'd rather miss one than put a wrong card in front of a senator.

## 2:15 My favorite Nexus feature (about 15 s)
My favorite feature about Fireworks Nexus is {your pick}.
{Example from the build. A suggestion you can check in data/evals/report.md: "Auto, and that every response says which model served it. On the Nov 30 replay Auto used a DeepSeek flash model for 481 of 484 calls and a GLM model for 3, and I never had to pick."}

## 2:30 Close (about 5 s)
[Haply wordmark. Repo link. "Video: U.S. Senate Committee on Banking, Housing, and Urban Affairs. Transcripts: govinfo.gov."]
Haply. The record, on time.
