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
const STAGES = ["screen", "retrieval", "judge", "check", "gate", "queue", "other"] as const;

function NotMeasured() {
  return <span className="metric-not">not measured</span>;
}

function formatMs(ms: number): string {
  return `${formatNumber(Math.round(ms))} ms`;
}

function formatUsd(n: number): string {
  return n >= 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(4)}`;
}

function formatTimestamp(iso: string): string {
  const date = formatDate(iso.slice(0, 10));
  const time = iso.length >= 16 ? iso.slice(11, 16) : "";
  return time ? `${date}, ${time} UTC` : date;
}

function formatBasis(basis: unknown): string | null {
  if (typeof basis === "string" && basis.trim().length > 0) return basis;
  if (!basis || typeof basis !== "object" || Array.isArray(basis)) return null;
  const b = basis as Record<string, unknown>;
  const model = typeof b.baselineModelId === "string" ? b.baselineModelId : null;
  const providerRaw = typeof b.baselineProvider === "string" ? b.baselineProvider : null;
  const provider = providerRaw
    ? providerRaw
        .replace(/^PROVIDER_/, "")
        .toLowerCase()
        .replace(/^./, (ch) => ch.toUpperCase())
    : null;
  const hasPriceVersions =
    Array.isArray(b.priceVersionIds) && b.priceVersionIds.length > 0;
  const parts: string[] = [];
  if (model) parts.push(provider ? `${model} (${provider})` : model);
  else if (provider) parts.push(provider);
  if (hasPriceVersions) parts.push("list prices");
  if (parts.length === 0) return null;
  return `baseline: ${parts.join(" ")}`;
}

function countOf(label: string, data: ReplayData): number | null {
  if (label === "No prior statement") return data.metrics.noPriorStatementCount;
  const v = data.metrics.cardsByLabel?.[label];
  return typeof v === "number" ? v : null;
}

export function HowItWorks({ data }: { data: ReplayData }) {
  const m = data.metrics;
  const servedModels = Object.entries(m.modelsServed ?? {});
  const calls = m.tokens?.calls ?? null;
  const cards = m.cardsTotal ?? null;
  const savings = data.accountSavings ?? null;
  const savingsUnchangedSince =
    savings?.unchangedSince ??
    (savings?.unchangedSincePrevious ? savings.previousQueriedAt ?? null : null);
  const savingsTotal = savings?.total ?? null;
  const videoClock = data.hearing.clock === "video-length";
  const noQueueWait = m.anyQueueWait === false;
  const runSpread = m.runSpread ?? null;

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
          <span className="metric-sub mono">including queue</span>
          {noQueueWait ? (
            <span className="metric-sub mono">no call waited for a slot in this run</span>
          ) : null}
          <span className="metric-sub mono">
            source: uncached fresh replay cards, msToCard
          </span>
          {runSpread ? (
            <span className="metric-sub mono">
              three uncached runs: p50 {formatMs(runSpread.p50MsToCard.min)} to{" "}
              {formatMs(runSpread.p50MsToCard.max)}
              {runSpread.p95MsToCard
                ? `, p95 ${formatMs(runSpread.p95MsToCard.min)} to ${formatMs(runSpread.p95MsToCard.max)}`
                : ""}
              ; Position changed{" "}
              {formatNumber(runSpread.positionChangedCards.min)} to{" "}
              {formatNumber(runSpread.positionChangedCards.max)} cards
            </span>
          ) : null}
        </div>

        <div className="metric">
          <span className="metric-label mono">Time to card, p95</span>
          {m.p95MsToCard === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatMs(m.p95MsToCard)}</span>
          )}
          <span className="metric-sub mono">including queue</span>
          {noQueueWait ? (
            <span className="metric-sub mono">no call waited for a slot in this run</span>
          ) : null}
          <span className="metric-sub mono">
            source: uncached fresh replay cards, msToCard
          </span>
        </div>

        {!noQueueWait ? (
          <>
            <div className="metric">
              <span className="metric-label mono">Time to card, p50</span>
              {m.p50MsToCardWork === null ? (
                <NotMeasured />
              ) : (
                <span className="metric-value mono">{formatMs(m.p50MsToCardWork)}</span>
              )}
              <span className="metric-sub mono">work only, queue excluded</span>
              <span className="metric-sub mono">
                source: msToCard minus queue wait before the card
              </span>
            </div>

            <div className="metric">
              <span className="metric-label mono">Time to card, p95</span>
              {m.p95MsToCardWork === null ? (
                <NotMeasured />
              ) : (
                <span className="metric-value mono">{formatMs(m.p95MsToCardWork)}</span>
              )}
              <span className="metric-sub mono">work only, queue excluded</span>
              <span className="metric-sub mono">
                source: msToCard minus queue wait before the card
              </span>
            </div>
          </>
        ) : null}

        <div className="metric">
          <span className="metric-label mono">Cost of the run</span>
          {m.totalCost === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatUsd(m.totalCost)}</span>
          )}
          <span className="metric-sub mono">
            source: sum of usage.cost, {calls === null ? "calls not measured" : `${formatNumber(calls)} calls`}
          </span>
        </div>

        <div className="metric">
          <span className="metric-label mono">
            {videoClock ? "Cost per hour of hearing video" : "Cost per hearing hour"}
          </span>
          {m.costPerHearingHour === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatUsd(m.costPerHearingHour)}</span>
          )}
          <span className="metric-sub mono">
            {videoClock
              ? "source: sum of usage.cost over the hearing video duration"
              : "source: sum of usage.cost over the replay timeline duration"}
          </span>
        </div>

        <div className="metric">
          <span className="metric-label mono">Cost per card</span>
          {m.costPerCard === null ? (
            <NotMeasured />
          ) : (
            <span className="metric-value mono">{formatUsd(m.costPerCard)}</span>
          )}
          <span className="metric-sub mono">
            source: sum of usage.cost over {cards === null ? "cards not measured" : `${formatNumber(cards)} cards`}
          </span>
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

        <div className="metric metric-wide">
          <span className="metric-label mono">Per-stage time, median / p95</span>
          {m.stageMs === null ? (
            <NotMeasured />
          ) : (
            <table className="metric-stage">
              <thead>
                <tr>
                  <th className="mono">Stage</th>
                  <th className="mono">Median</th>
                  <th className="mono">p95</th>
                  <th className="mono">TTFT p50</th>
                  <th className="mono">TTFT p95</th>
                  <th className="mono">Median completion tokens</th>
                </tr>
              </thead>
              <tbody>
                {STAGES.map((stage) => {
                  const timing = m.stageMs?.[stage];
                  const ttft =
                    stage === "screen"
                      ? m.stageTtftMs?.screen
                      : stage === "judge"
                        ? m.stageTtftMs?.judge
                        : stage === "check"
                          ? m.stageTtftMs?.check ?? null
                          : null;
                  const tokens =
                    stage === "screen"
                      ? m.stageCompletionTokensMedian?.screen
                      : stage === "judge"
                        ? m.stageCompletionTokensMedian?.judge
                        : stage === "check"
                          ? m.stageCompletionTokensMedian?.check
                          : null;
                  const hasModelStage = stage === "screen" || stage === "judge" || stage === "check";
                  return (
                    <tr key={stage}>
                      <td className="mono">{stage}</td>
                      <td className="mono">
                        {timing && timing.median !== null ? (
                          formatMs(timing.median)
                        ) : (
                          <NotMeasured />
                        )}
                      </td>
                      <td className="mono">
                        {timing && timing.p95 !== null ? (
                          formatMs(timing.p95)
                        ) : (
                          <NotMeasured />
                        )}
                      </td>
                      <td className="mono">
                        {hasModelStage ? (
                          ttft && ttft.p50 !== null ? (
                            formatMs(ttft.p50)
                          ) : (
                            <NotMeasured />
                          )
                        ) : (
                          "n/a"
                        )}
                      </td>
                      <td className="mono">
                        {hasModelStage ? (
                          ttft && ttft.p95 !== null ? (
                            formatMs(ttft.p95)
                          ) : (
                            <NotMeasured />
                          )
                        ) : (
                          "n/a"
                        )}
                      </td>
                      <td className="mono">
                        {hasModelStage ? (
                          tokens !== null && tokens !== undefined ? (
                            formatNumber(tokens)
                          ) : (
                            <NotMeasured />
                          )
                        ) : (
                          "n/a"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <span className="metric-sub mono">
            source: uncached fresh replay, per-call ms and per-event queueMs
          </span>
        </div>

        <div className="metric metric-wide">
          <span className="metric-label mono">Fireworks account, build week</span>
          {savingsTotal === null || savingsTotal.actualTotalCost?.usd === null || savingsTotal.actualTotalCost === null ? (
            <NotMeasured />
          ) : (
            <>
              <span className="metric-value mono">
                {formatUsd(savingsTotal.actualTotalCost.usd)}
              </span>
              <span className="metric-sub mono">
                actual total cost; baseline{" "}
                {savingsTotal.baselineCost?.usd === null ||
                savingsTotal.baselineCost === null
                  ? "not measured"
                  : formatUsd(savingsTotal.baselineCost.usd)}
                , estimated savings{" "}
                {savingsTotal.estimatedSavings?.usd === null ||
                savingsTotal.estimatedSavings === null
                  ? "not measured"
                  : formatUsd(savingsTotal.estimatedSavings.usd)}
              </span>
            </>
          )}
          <span className="metric-sub mono">
            whole Fireworks account for the build week, including the coding agent's own calls, not this replay
          </span>
          <span className="metric-sub mono">
            source: usageSavings query
            {savings?.range ? `, ${savings.range.start} to ${savings.range.end}` : ""}
            {savings?.basis ? `, ${formatBasis(savings.basis) ?? "basis not described"}` : ""}
          </span>
          {savings?.queriedAt ? (
            <span className="metric-sub mono">
              read {formatTimestamp(savings.queriedAt)}
            </span>
          ) : null}
          {savingsUnchangedSince ? (
            <span className="metric-sub mono">
              unchanged since {formatTimestamp(savingsUnchangedSince)}; the savings API can lag
            </span>
          ) : null}
        </div>
      </section>
    </div>
  );
}
