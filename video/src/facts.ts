// Every number the video shows. Each must be copied from data/evals/report.md or a run report
// in .agent/runs/ after the final eval run, with its source next to it. A null value makes the
// render fail, so nothing unverified can reach the video.
export const FACTS: Record<string, string | null> = {
  // "Web replay (uncached run)": 126 of 215 sentences escalated.
  escalationRate: "58.6%",
  // Same section: usage.cost sum 1.15187511 over the Senate video's 9972.14 s (media run 50027643803 log) = 0.4158.
  costPerHearingHour: "$0.42",
  // Same section: p50 ms to card 10057.
  timeToCardP50: "10.1 s",
  // Same section: the "retire that word" card, msToCard 6277.
  demoTimeToCard: "6.3 s",
  // "Labelled reversals A to D": A and D caught.
  catchRate: "2 of 4",
  hearings: "8", // data/hearings.json (8 entries)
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
