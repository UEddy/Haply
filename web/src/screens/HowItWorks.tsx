import type { ReplayData } from "../types";
import { formatDate, formatNumber, formatPercent } from "../format";
import { ArrowIcon } from "../components/Icons";
import { Seal, sealTone } from "../components/Seal";

const STEPS = [
  {
    n: "01",
    title: "Screen every sentence",
    body: "Each sentence the witness speaks goes to Nexus Auto as the hearing runs.",
  },
  {
    n: "02",
    title: "Retrieve earlier positions",
    body: "Haply pulls the same speaker's earlier sworn sentences from the corpus, from hearings before today.",
  },
  {
    n: "03",
    title: "Judge",
    body: "The model compares today's sentence with the earlier ones and labels the result.",
  },
  {
    n: "04",
    title: "Verbatim gate",
    body: "A quote reaches the rail only if it matches the corpus word for word, with date and page.",
  },
];

const LABELS = ["Position changed", "Consistent with the record", "No prior statement"] as const;

function NotMeasured() {
  return <span className="metric-not">not measured</span>;
}

function formatMs(ms: number): string {
  return `${formatNumber(ms)} ms`;
}

function countOf(label: string, data: ReplayData): number | null {
  if (label === "No prior statement") return data.metrics.noPriorStatementCount;
  const v = data.metrics.cardsByLabel?.[label];
  return typeof v === "number" ? v : null;
}

export function HowItWorks({ data }: { data: ReplayData }) {
  const m = data.metrics;
  const servedModels = Object.entries(m.modelsServed ?? {});

  return (
    <div className="how-screen">
      <div className="screen-head">
        <h1 className="screen-title">How it works</h1>
        <p className="screen-sub">
          Haply screens each sentence, finds the witness's own earlier sworn words, and checks
          them against the record before anything reaches the rail.
        </p>
      </div>

      <figure className="pipeline-diagram" aria-label="Haply pipeline">
        <div className="pipeline-track">
          {STEPS.map((step, i) => (
            <div className="pipeline-item" key={step.n}>
              <div className="pipeline-node">
                <span className="pipeline-n mono">{step.n}</span>
                <h2 className="pipeline-title">{step.title}</h2>
                <p className="pipeline-body">{step.body}</p>
              </div>
              {i < STEPS.length - 1 ? (
                <span className="pipeline-arrow" aria-hidden={true}>
                  <ArrowIcon />
                </span>
              ) : null}
            </div>
          ))}
        </div>
        <figcaption className="pipeline-caption mono">
          Replay hearing {data.hearing.packageId}, {formatDate(data.hearing.date)}
        </figcaption>
      </figure>

      <section className="metrics" aria-label="Replay metrics">
        <div className="metric">
          <span className="metric-label mono">Sentences screened</span>
          {m.sentencesScreened === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatNumber(m.sentencesScreened)}</span>
          )}
        </div>

        <div className="metric">
          <span className="metric-label mono">Escalation rate</span>
          {m.escalationRate === null ? (
            <NotMeasured />
          ) : (
            <>
              <span className="metric-value mono">{formatPercent(m.escalationRate)}</span>
              {m.escalatedCount !== null && m.sentencesScreened !== null ? (
                <span className="metric-sub mono">
                  {formatNumber(m.escalatedCount)} of {formatNumber(m.sentencesScreened)}{" "}
                  sentences
                </span>
              ) : null}
            </>
          )}
        </div>

        <div className="metric">
          <span className="metric-label mono">Time to card, p50</span>
          {m.p50MsToCard === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatMs(m.p50MsToCard)}</span>
          )}
        </div>

        <div className="metric">
          <span className="metric-label mono">Time to card, p95</span>
          {m.p95MsToCard === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatMs(m.p95MsToCard)}</span>
          )}
        </div>

        <div className="metric metric-wide">
          <span className="metric-label mono">Cards before the answer ended</span>
          {m.shareCardsBeatAnswer === null ? (
            <NotMeasured />
          ) : (
            <>
              <span className="metric-value mono">
                {formatPercent(m.shareCardsBeatAnswer)}
              </span>
              {m.cardsBeatingAnswer !== null && m.cardsTotal !== null ? (
                <span className="metric-sub mono">
                  {formatNumber(m.cardsBeatingAnswer)} of {formatNumber(m.cardsTotal)} cards
                </span>
              ) : null}
            </>
          )}
        </div>

        <div className="metric metric-wide">
          <span className="metric-label mono">Cards by label</span>
          <ul className="metric-list">
            {LABELS.map((label) => {
              const count = countOf(label, data);
              return (
                <li key={label} className="metric-list-row">
                  <Seal label={label} tone={sealTone(label)} small />
                  <span className="metric-list-count mono">
                    {count === null ? <NotMeasured /> : formatNumber(count)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="metric metric-wide">
          <span className="metric-label mono">Tokens</span>
          {m.tokens === null ||
          m.tokens.totalTokens === null ||
          m.tokens.promptTokens === null ||
          m.tokens.completionTokens === null ||
          m.tokens.calls === null ? (
            <NotMeasured />
          ) : (
            <>
              <span className="metric-value mono">
                {formatNumber(m.tokens.totalTokens)}
              </span>
              <span className="metric-sub mono">
                {formatNumber(m.tokens.promptTokens)} prompt,{" "}
                {formatNumber(m.tokens.completionTokens)} completion,{" "}
                {formatNumber(m.tokens.calls)} calls
              </span>
            </>
          )}
        </div>

        <div className="metric metric-wide">
          <span className="metric-label mono">Models Nexus Auto served</span>
          {servedModels.length === 0 ? (
            <NotMeasured />
          ) : (
            <ul className="metric-list">
              {servedModels.map(([model, count]) => (
                <li key={model} className="metric-model-row">
                  <span className="metric-model mono">{model}</span>
                  <span className="metric-list-count mono">{formatNumber(count)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
