# Haply demo video: script for Eddy to read

Read it in your own voice (the rules ban AI voiceovers; any language is allowed).
Numbers in {braces} get filled in from the final eval report before you record.
Lines in [brackets] are what is on screen, not spoken.

## 0:00 Cold open (about 10 s)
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
I wrote each task and reviewed each run. Auto picked the model per turn: {coding model split, from the run reports}.
Haply calls Nexus Auto at runtime too. It screens every sentence of testimony and only escalates the ones that look like a position.
On the Nov 30 hearing, {escalation rate} of sentences went up, at {cost per hearing hour} per hearing hour.

## 1:30 Demo (about 45 s)
[Replay screen: the Nov 30 hearing plays sentence by sentence.]
Here's the real Nov 30 hearing, replayed from the transcript.
[Card lands on "retire that word".]
Powell says it's time to retire that word, and the card lands in {time to card}: July 15, page 24, "clearly temporary", with a follow-up question ready.
[Record screen: Powell's timeline on inflation.]
This is his record on inflation across {n} hearings, with the point where his position changed.
[Evals panel.]
On real reversals it caught {catch rate}, with {false cards per hour} weak cards per hearing hour on hearings with no reversal.

## 2:15 My favorite Nexus feature (about 15 s)
My favorite feature about Fireworks Nexus is {your pick}.
{Example from the build. Suggestion: "that every response tells me which model served it. In Haply, a flash model screened most sentences and a stronger model only judged the hard ones, and I can show you exactly which."}

## 2:30 Close (about 5 s)
[Haply wordmark. Repo link. "Video: U.S. Senate Committee on Banking, Housing, and Urban Affairs. Transcripts: govinfo.gov."]
Haply. The record, on time.
