// Every number the video shows. Each must be copied from data/evals/report.md or a run report
// in .agent/runs/ after the final eval run, with its source next to it. A null value makes the
// render fail, so nothing unverified can reach the video.
export const FACTS: Record<string, string | null> = {
  // "Web replay (uncached run)": 126 of 215 sentences escalated.
  escalationRate: "58.6%",
  // Same section: usage.cost sum 0.8024242849999998 over the Senate video's 9972.14 s (media run 50027643803 log) = 0.2897.
  costPerHearingHour: "$0.29",
  // Same section: p50 ms to card 7764.
  timeToCardP50: "7.8 s",
  // Same section: the "retire that word" card, msToCard 7764.
  demoTimeToCard: "7.8 s",
  // "Labelled reversals A to D": A and D caught (not held out; shown separately).
  catchRate: "2 of 4",
  // "Held-out hearings (locked in task 006a, run once in 006c)": H1 to H3 all caught.
  heldoutRecall: "3 of 3",
  hearings: "10", // data/hearings.json (10 entries)
};

// In draft mode an unfilled fact shows as [pending]; the final render passes draft=false and fails instead.
export const fact = (key: string, draft: boolean): string => {
  const v = FACTS[key];
  if (v === null || v === undefined) {
    if (draft) return "[pending]";
    throw new Error(`Unfilled fact: ${key}`);
  }
  return v;
};
