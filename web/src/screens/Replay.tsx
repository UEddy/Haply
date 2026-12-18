import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CardData, ReplayData, TranscriptSentence } from "../types";
import { formatClock, formatDate, speakerLabelWithPeriod } from "../format";
import { CardBody } from "../components/CardBody";
import { ChevronIcon, PauseIcon, PlayIcon } from "../components/Icons";
import { Seal, sealTone } from "../components/Seal";

const SPEEDS = [1, 4, 16, 64];

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function currentSentenceIndex(transcript: TranscriptSentence[], clock: number): number {
  let lo = 0;
  let hi = transcript.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (transcript[mid].tStart <= clock) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

function findDemoCard(cards: CardData[]): CardData | undefined {
  return cards.find(
    (c) =>
      c.label === "Position changed" &&
      c.prior.date === "2021-07-15" &&
      c.prior.page === 24,
  );
}

export function Replay({ data }: { data: ReplayData }) {
  const { transcript, cards, events, metrics } = data;
  const duration = transcript.length > 0 ? transcript[transcript.length - 1].tEnd : 0;

  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const demoCard = useMemo(() => findDemoCard(cards), [cards]);
  const changedCards = useMemo(
    () => cards.filter((c) => c.label === "Position changed"),
    [cards],
  );

  const currentIndex = useMemo(
    () => currentSentenceIndex(transcript, clock),
    [transcript, clock],
  );
  const visible = useMemo(
    () => transcript.slice(0, currentIndex + 1),
    [transcript, currentIndex],
  );

  const visibleCards = useMemo(
    () => cards.filter((c) => clock >= c.appearAt).slice().reverse(),
    [cards, clock],
  );

  const noPriorCount = useMemo(
    () =>
      events.filter(
        (e) =>
          e.label === "No prior statement" &&
          clock >= e.tEnd + (e.msToCard ?? 0) / 1000,
      ).length,
    [events, clock],
  );

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setClock((prev) => Math.min(duration, prev + dt * speedRef.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  useEffect(() => {
    if (playing && clock >= duration) setPlaying(false);
  }, [playing, clock, duration]);

  useEffect(() => {
    const container = transcriptRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>("[data-current-sentence]");
    if (!el) return;
    const target = Math.max(0, el.offsetTop - container.clientHeight * 0.55);
    container.scrollTo({
      top: target,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [currentIndex]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [visibleCards.length]);

  const jumpToCard = useCallback(
    (card: CardData) => {
      setPlaying(false);
      setClock(Math.min(duration, card.appearAt + 0.05));
    },
    [duration],
  );

  const jumpToDemo = useCallback(() => {
    if (!demoCard) return;
    const sentence = transcript.find((s) => s.id === demoCard.sentenceId);
    if (!sentence) return;
    setClock(sentence.tStart);
    setPlaying(true);
  }, [demoCard, transcript]);

  const togglePlay = () => {
    if (!playing && clock >= duration) setClock(0);
    setPlaying((p) => !p);
  };

  const toggleExpanded = (index: number) => {
    setExpanded((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="replay-screen">
      <section className="transcript-pane" aria-label="Hearing transcript">
        <div className="transcript-head">
          <div>
            <h1 className="hearing-title">{data.hearing.hearingName}</h1>
            <p className="hearing-sub">
              <span className="mono">{formatDate(data.hearing.date)}</span>
              <span className="dot-sep" aria-hidden={true}>/</span>
              <span>{data.hearing.committee}</span>
              <span className="dot-sep" aria-hidden={true}>/</span>
              <span className="mono">
                {data.hearing.shrg ? `S. Hrg. ${data.hearing.shrg}` : data.hearing.packageId}
              </span>
              <span className="folio folio-head">
                {`p. ${visible[visible.length - 1]?.page ?? transcript[0]?.page ?? 1}`}
              </span>
            </p>
          </div>
        </div>

        <div className="transcript" ref={transcriptRef}>
          {visible.map((s, i) => {
            const prev = i > 0 ? visible[i - 1] : undefined;
            const newSpeaker =
              !prev || prev.speaker !== s.speaker || prev.speakerLabel !== s.speakerLabel;
            const newPage = !prev || prev.page !== s.page;
            const isCurrent = i === currentIndex;
            return (
              <div
                key={s.id}
                className={isCurrent ? "t-row is-current" : "t-row"}
                data-current-sentence={isCurrent ? "" : undefined}
              >
                <div className="t-gutter">
                  {newPage ? <span className="folio">{`p. ${s.page}`}</span> : null}
                  <span className="line-no mono">{String(i + 1).padStart(3, "0")}</span>
                </div>
                <div className="t-body">
                  {newSpeaker ? (
                    <div className="t-speaker">{speakerLabelWithPeriod(s.speakerLabel)}</div>
                  ) : null}
                  <p className="t-text">{s.text}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="player" role="region" aria-label="Replay player">
          <div className="player-main">
            <button
              type="button"
              className="play-btn"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <div className="scrubber">
              <input
                className="scrubber-input"
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={Math.min(clock, duration)}
                onChange={(e) => setClock(Number(e.target.value))}
                aria-label="Replay position"
              />
              <div className="scrubber-marks">
                {changedCards.map((c) => (
                  <button
                    key={c.index}
                    type="button"
                    className="scrubber-mark"
                    style={{ left: `${duration > 0 ? (c.appearAt / duration) * 100 : 0}%` }}
                    onClick={() => jumpToCard(c)}
                    aria-label={`Jump to Position changed card at ${formatClock(c.appearAt)}`}
                    title={`Position changed at ${formatClock(c.appearAt)}`}
                  />
                ))}
              </div>
            </div>
            <div className="clock mono">
              {formatClock(clock)}
              <span className="clock-sep">/</span>
              {formatClock(duration)}
            </div>
          </div>
          <div className="player-sub">
            <div className="speeds" role="group" aria-label="Playback speed">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={speed === s ? "speed-btn is-on" : "speed-btn"}
                  aria-pressed={speed === s}
                  onClick={() => setSpeed(s)}
                >
                  {s}x
                </button>
              ))}
            </div>
            {demoCard ? (
              <button type="button" className="demo-btn" onClick={jumpToDemo}>
                Jump to the demo moment
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <aside className="card-rail" aria-label="Cards">
        <div className="rail-head">
          <div className="rail-title-row">
            <h2 className="rail-title">Cards</h2>
            <span className="rail-count mono">{visibleCards.length}</span>
          </div>
          <div className="rail-noprior">
            <span>No prior statement</span>
            <span className="mono">{noPriorCount}</span>
          </div>
        </div>
        <div className="rail-list" ref={railRef}>
          {visibleCards.length === 0 ? (
            <p className="rail-empty">
              {demoCard
                ? "Cards appear as the witness speaks. Press play, or jump to the demo moment."
                : "Cards appear as the witness speaks. Press play."}
            </p>
          ) : null}
          {visibleCards.map((card) => {
            const tone = sealTone(card.label);
            if (card.label === "Position changed") {
              return (
                <article key={card.index} className="card card-changed">
                  <div className="card-top">
                    <Seal label={card.label} tone={tone} />
                    <span className="card-time mono">{formatClock(card.appearAt)}</span>
                  </div>
                  <CardBody card={card} />
                </article>
              );
            }
            const isOpen = expanded[card.index] === true;
            return (
              <article key={card.index} className={isOpen ? "card card-record is-open" : "card card-record"}>
                <button
                  type="button"
                  className="record-row"
                  aria-expanded={isOpen}
                  onClick={() => toggleExpanded(card.index)}
                >
                  <Seal label={card.label} tone={tone} small />
                  <span className="record-row-meta mono">
                    {formatDate(card.prior.date)}
                    <span className="record-row-page">p. {card.current.page}</span>
                  </span>
                  <ChevronIcon open={isOpen} />
                </button>
                {isOpen ? <CardBody card={card} /> : null}
              </article>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
