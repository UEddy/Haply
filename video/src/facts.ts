// Every number the video shows. Each must be copied from data/evals/report.md or a run report
// in .agent/runs/ after the final eval run, with its source next to it. A null value makes the
// render fail, so nothing unverified can reach the video.
export const FACTS: Record<string, string | null> = {
  escalationRate: null, // data/evals/report.md, Nov 30 replay
  costPerHearingHour: null, // data/evals/report.md
  timeToCardP50: null, // data/evals/report.md
  catchRate: null, // data/evals/report.md, real reversal pairs
  falseCardsPerHour: null, // data/evals/report.md, controls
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
