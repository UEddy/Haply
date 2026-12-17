import { useMemo, useState } from "react";
import type { CardData, HearingRow, Position } from "../types";
import { formatDate, sentenceIdsOf } from "../format";
import { Seal } from "../components/Seal";

interface RecordProps {
  positions: Position[];
  hearings: HearingRow[];
  cards: CardData[];
}

type Active =
  | { kind: "position"; position: Position; linked: boolean }
  | { kind: "current"; card: CardData };

interface LinkLine {
  card: CardData;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  priorSentenceId: string;
}

const PLOT_MIN = 24;
const PLOT_SPAN = 952;
const ROW_H = 28;
const TOP_TOPIC_COUNT = 12;

function dateMs(date: string): number {
  return new Date(`${date}T00:00:00Z`).getTime();
}

function shortName(title: string): string {
  return title.replace(/^THE\s+/i, "");
}

export function Record({ positions, hearings, cards }: RecordProps) {
  const [active, setActive] = useState<Active | null>(null);
  const [showAllTopics, setShowAllTopics] = useState(false);

  const hearingName = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of hearings) map.set(h.packageId, shortName(h.title));
    return map;
  }, [hearings]);

  const hearingCommittee = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of hearings) map.set(h.packageId, h.committee);
    return map;
  }, [hearings]);

  const { dates, xForDate, rows, linksByTopic } = useMemo(() => {
    const dateSet = new Set<string>();
    for (const p of positions) dateSet.add(p.date);
    const dates = [...dateSet].sort();
    const min = dateMs(dates[0]);
    const max = dateMs(dates[dates.length - 1]);
    const span = max - min || 1;
    const xForDate = (date: string): number =>
      PLOT_MIN + ((dateMs(date) - min) / span) * PLOT_SPAN;

    const byTopic = new Map<string, Position[]>();
    for (const p of positions) {
      const list = byTopic.get(p.topic) ?? [];
      list.push(p);
      byTopic.set(p.topic, list);
    }
    const rows = [...byTopic.entries()]
      .map(([topic, list]) => ({
        topic,
        positions: list.slice().sort((a, b) => a.date.localeCompare(b.date)),
      }))
      .sort((a, b) => b.positions.length - a.positions.length || a.topic.localeCompare(b.topic));

    const changedCards = cards.filter((c) => c.label === "Position changed");
    const linksByTopic = new Map<string, LinkLine[]>();
    for (const row of rows) {
      const topicLinks: LinkLine[] = [];
      for (const card of changedCards) {
        if (!card.prior.sentenceId) continue;
        const matches = row.positions
          .map((p, i) => ({ p, i }))
          .filter(({ p }) => sentenceIdsOf(p).includes(card.prior.sentenceId!));
        if (matches.length === 0) continue;
        const sameDay = row.positions.filter((p) => p.date === matches[0].p.date);
        const dayIdx = sameDay.findIndex((p) => p.sentenceId === matches[0].p.sentenceId);
        const count = sameDay.length;
        const fromY = ROW_H / 2 + (dayIdx - (count - 1) / 2) * 5;
        const cardLinks = topicLinks.filter((l) => l.priorSentenceId === card.prior.sentenceId);
        const toY = ROW_H / 2 + (cardLinks.length === 0 ? -4 : 4) * (cardLinks.length % 2 === 0 ? -1 : 1) * (1 + Math.floor(cardLinks.length / 2));
        topicLinks.push({
          card,
          fromX: xForDate(matches[0].p.date),
          fromY,
          toX: xForDate(card.current.date),
          toY,
          priorSentenceId: card.prior.sentenceId,
        });
      }
      if (topicLinks.length > 0) linksByTopic.set(row.topic, topicLinks);
    }

    return { dates, xForDate, rows, linksByTopic };
  }, [positions, cards]);

  const linkedPriorIds = useMemo(() => {
    const set = new Set<string>();
    for (const card of cards) {
      if (card.label === "Position changed" && card.prior.sentenceId) {
        set.add(card.prior.sentenceId);
      }
    }
    return set;
  }, [cards]);

  const topTopics = useMemo(
    () => new Set(rows.slice(0, TOP_TOPIC_COUNT).map((r) => r.topic)),
    [rows],
  );
  const visibleRows = showAllTopics
    ? rows
    : rows.filter((r) => topTopics.has(r.topic) || linksByTopic.has(r.topic));
  const hasMoreTopics = rows.some(
    (r) => !topTopics.has(r.topic) && !linksByTopic.has(r.topic),
  );

  const activeHearingName = (packageId: string): string =>
    hearingName.get(packageId) ?? packageId;
  const activeHearingCommittee = (packageId: string): string | null =>
    hearingCommittee.get(packageId) ?? null;

  return (
    <div className="record-screen">
      <div className="screen-head">
        <h1 className="screen-title">Record</h1>
        <p className="screen-sub">
          Powell's positions across the hearings in the corpus. Each mark is one sworn
          sentence. Lines mark the prior side of a Position changed card.
        </p>
      </div>

      <div className="record-layout">
        <aside className="record-detail" aria-live="polite">
          {active === null ? (
            <div className="detail-empty">
              <span className="detail-kicker mono">Position</span>
              <p>Hover or focus a mark to read the verbatim sentence with its date and page.</p>
            </div>
          ) : active.kind === "position" ? (
            <div>
              <div className="detail-top">
                <span className="detail-kicker mono">Position</span>
                {active.linked ? <Seal label="Position changed" tone="changed" small /> : null}
              </div>
              <h2 className="detail-topic">{active.position.topic}</h2>
              {active.position.sentences && active.position.sentences.length > 0 ? (
                active.position.sentences.map((s) => (
                  <blockquote key={s.id} className="detail-quote">
                    {s.text}
                  </blockquote>
                ))
              ) : (
                <blockquote className="detail-quote">{active.position.text}</blockquote>
              )}
              <div className="detail-meta mono">
                <span>{formatDate(active.position.date)}</span>
                <span>{activeHearingName(active.position.packageId)}</span>
                {activeHearingCommittee(active.position.packageId) ? (
                  <span>{activeHearingCommittee(active.position.packageId)}</span>
                ) : null}
                <span className="folio folio-paper">p. {active.position.page}</span>
              </div>
            </div>
          ) : (
            <div>
              <div className="detail-top">
                <span className="detail-kicker mono">Current statement</span>
                <Seal label="Position changed" tone="changed" small />
              </div>
              <blockquote className="detail-quote">{active.card.current.text}</blockquote>
              <div className="detail-meta mono">
                <span>{formatDate(active.card.current.date)}</span>
                <span>{active.card.current.hearingName}</span>
                <span className="folio folio-paper">p. {active.card.current.page}</span>
              </div>
            </div>
          )}
        </aside>

        <div className="record-table-wrap">
          <div className="record-table">
            <div className="record-axis">
              <div className="record-axis-label mono">Topic</div>
              <div className="record-axis-plot">
                {dates.map((d) => (
                  <span
                    key={d}
                    className="axis-tick mono"
                    style={{ left: `${xForDate(d) / 10}%` }}
                  >
                    {formatDate(d)}
                  </span>
                ))}
              </div>
            </div>

            <div className="record-body">
              <div className="record-grid" aria-hidden={true}>
                {dates.map((d) => (
                  <span
                    key={d}
                    className="grid-line"
                    style={{ left: `${xForDate(d) / 10}%` }}
                  />
                ))}
              </div>
              {visibleRows.map((row) => {
                const topicLinks = linksByTopic.get(row.topic) ?? [];
                const datesInRow = [...new Set(row.positions.map((p) => p.date))];
                let rowHeight = ROW_H;
                for (const d of datesInRow) {
                  const n = row.positions.filter((p) => p.date === d).length;
                  const cols = Math.min(4, n);
                  const gridRows = Math.ceil(n / cols);
                  rowHeight = Math.max(rowHeight, gridRows * 9 + 8);
                }
                const layout = row.positions.map((p) => {
                  const sameDay = row.positions.filter((x) => x.date === p.date);
                  const dayIdx = sameDay.indexOf(p);
                  const cols = Math.min(4, sameDay.length);
                  const gridRows = Math.ceil(sameDay.length / cols);
                  const col = dayIdx % cols;
                  const gridRow = Math.floor(dayIdx / cols);
                  const dx = (col - (cols - 1) / 2) * 10;
                  const y = rowHeight / 2 + (gridRow - (gridRows - 1) / 2) * 9;
                  return { p, x: xForDate(p.date) + dx, y };
                });
                const bySentence = new Map<string, { x: number; y: number }>();
                for (const item of layout) {
                  for (const sid of sentenceIdsOf(item.p)) {
                    bySentence.set(sid, { x: item.x, y: item.y });
                  }
                }
                const currentMarks = new Map<number, { card: CardData; y: number }>();
                topicLinks.forEach((l, i) => {
                  const y = rowHeight / 2 + (i % 2 === 0 ? -6 : 6);
                  currentMarks.set(i, { card: l.card, y });
                });
                return (
                  <div
                    className="timeline-row"
                    key={row.topic}
                    style={{ height: `${rowHeight}px` }}
                  >
                    <div className="timeline-topic" title={row.topic}>
                      {row.topic}
                      <span className="timeline-topic-count mono">{row.positions.length}</span>
                    </div>
                    <div className="timeline-plot" style={{ height: `${rowHeight}px` }}>
                      {topicLinks.length > 0 ? (
                        <svg
                          className="record-lines"
                          viewBox={`0 0 1000 ${rowHeight}`}
                          preserveAspectRatio="none"
                          aria-hidden={true}
                        >
                          {topicLinks.map((l, i) => {
                            const from = bySentence.get(l.priorSentenceId);
                            return (
                              <line
                                key={l.card.index}
                                x1={from?.x ?? l.fromX}
                                y1={from?.y ?? l.fromY}
                                x2={l.toX}
                                y2={currentMarks.get(i)?.y ?? l.toY}
                                stroke="var(--vermilion)"
                                strokeWidth="1.2"
                                vectorEffect="non-scaling-stroke"
                              />
                            );
                          })}
                        </svg>
                      ) : null}

                      {layout.map(({ p, x, y }, i) => {
                        const linked = sentenceIdsOf(p).some((id) => linkedPriorIds.has(id));
                        const isActive =
                          active?.kind === "position" &&
                          active.position.sentenceId === p.sentenceId &&
                          active.position.packageId === p.packageId;
                        return (
                          <button
                            key={`${p.packageId}-${p.sentenceId}-${i}`}
                            type="button"
                            className={`record-mark${linked ? " is-linked" : ""}${isActive ? " is-active" : ""}`}
                            style={{
                              left: `${x / 10}%`,
                              top: `${y}px`,
                            }}
                            onMouseEnter={() =>
                              setActive({ kind: "position", position: p, linked })
                            }
                            onFocus={() =>
                              setActive({ kind: "position", position: p, linked })
                            }
                            aria-label={`${p.topic}, ${formatDate(p.date)}, page ${p.page}: ${p.text}`}
                          />
                        );
                      })}

                      {topicLinks.map((l, i) => {
                        const mark = currentMarks.get(i);
                        if (!mark) return null;
                        const x = xForDate(mark.card.current.date);
                        return (
                          <button
                            key={`current-${l.card.index}`}
                            type="button"
                            className="record-current-mark"
                            style={{ left: `${x / 10}%`, top: `${mark.y}px` }}
                            onMouseEnter={() => setActive({ kind: "current", card: mark.card })}
                            onFocus={() => setActive({ kind: "current", card: mark.card })}
                            aria-label={`Position changed, current statement, ${formatDate(mark.card.current.date)}, page ${mark.card.current.page}: ${mark.card.current.text}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {hasMoreTopics ? (
            <button
              type="button"
              className="record-toggle mono"
              onClick={() => setShowAllTopics((v) => !v)}
            >
              {showAllTopics ? "Show fewer topics" : `Show all topics (${rows.length})`}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
